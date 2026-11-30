let programData = null;
let takenCourses = new Set();
let activeCourseForNote = null;

// Load JSON data on startup
document.addEventListener("DOMContentLoaded", async () => {
  try {
    const response = await fetch("courses.json");
    programData = await response.json();

    document.getElementById("program-title").textContent = programData.programName;
    document.getElementById("institution-name").textContent =
      `${programData.institution} • Interactive Degree Planner`;

    setupDragAndDrop();
    setupModalEvents();
    renderBoard();
  } catch (error) {
    console.error("Error loading courses.json:", error);
    document.getElementById("program-title").textContent =
      "Error loading courses.json (Run via VS Code Live Server)";
  }
});

// Evaluate AND / OR prerequisites
function checkPrerequisites(course) {
  if (!course.prerequisites || course.prerequisites.length === 0) {
    return { met: true, reason: "None" };
  }

  const missingDescriptions = [];

  for (const group of course.prerequisites) {
    if (group.type === "AND") {
      const missing = group.courses.filter((c) => !takenCourses.has(c));
      if (missing.length > 0) {
        missingDescriptions.push(`Requires: ${missing.join(" AND ")}`);
      }
    } else if (group.type === "OR") {
      const hasAtLeastOne = group.courses.some((c) => takenCourses.has(c));
      if (!hasAtLeastOne) {
        missingDescriptions.push(`Requires: ${group.courses.join(" OR ")}`);
      }
    }
  }

  return {
    met: missingDescriptions.length === 0,
    reason: missingDescriptions.join(" | ")
  };
}

// Check if course is disabled because an equivalent/excluded course was taken
function checkExclusion(course) {
  if (!course.excludes || course.excludes.length === 0) return null;
  const takenEquivalent = course.excludes.find((c) => takenCourses.has(c));
  return takenEquivalent ? `Disabled: ${takenEquivalent} already taken` : null;
}

// Render all three columns dynamically
function renderBoard() {
  const listTaken = document.getElementById("list-taken");
  const listAvailable = document.getElementById("list-available");
  const listLocked = document.getElementById("list-locked");

  listTaken.innerHTML = "";
  listAvailable.innerHTML = "";
  listLocked.innerHTML = "";

  let countTaken = 0;
  let countAvailable = 0;
  let countLocked = 0;
  let totalCredits = 0;

  programData.courses.forEach((course) => {
    const isTaken = takenCourses.has(course.id);
    const exclusionMsg = checkExclusion(course);
    const prereqStatus = checkPrerequisites(course);

    if (isTaken) {
      totalCredits += course.credits;
      countTaken++;
      listTaken.appendChild(createCourseCard(course, "taken", "Completed"));
    } else if (exclusionMsg) {
      countLocked++;
      listLocked.appendChild(createCourseCard(course, "excluded", exclusionMsg));
    } else if (prereqStatus.met) {
      countAvailable++;
      listAvailable.appendChild(createCourseCard(course, "available", "Ready to enroll"));
    } else {
      countLocked++;
      listLocked.appendChild(createCourseCard(course, "locked", prereqStatus.reason));
    }
  });

  // Update counters
  document.getElementById("count-taken").textContent = countTaken;
  document.getElementById("count-available").textContent = countAvailable;
  document.getElementById("count-locked").textContent = countLocked;
  document.getElementById("credits-earned").textContent = `Credits Completed: ${totalCredits}`;
}

// Build an individual course card element
function createCourseCard(course, status, statusText) {
  const card = document.createElement("div");
  card.className = `course-card ${status}`;
  card.dataset.id = course.id;

  // Enable drag only for available or taken courses
  if (status === "available" || status === "taken") {
    card.draggable = true;
    card.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("text/plain", course.id);
    });
  }

  let actionBtnHTML = "";
  if (status === "available") {
    actionBtnHTML = `<button class="btn-take" onclick="toggleCourse('${course.id}', true)">+ Mark Taken</button>`;
  } else if (status === "taken") {
    actionBtnHTML = `<button class="btn-remove" onclick="toggleCourse('${course.id}', false)">Remove</button>`;
  }

  const noteHTML = course.notes
    ? `<div class="course-note-preview"><strong>Note:</strong> ${course.notes}</div>`
    : "";

  card.innerHTML = `
    <div class="card-top">
      <span class="course-code">${course.id}</span>
      <span class="course-credits">${course.credits} Credits</span>
    </div>
    <div class="course-title">${course.title}</div>
    <div class="course-meta">${statusText}</div>
    ${noteHTML}
    <div class="card-actions">
      ${actionBtnHTML}
      <button class="btn-note" onclick="openNoteModal('${course.id}')">✏️ Edit Note</button>
    </div>
  `;

  return card;
}

// Add or remove a course from Taken
function toggleCourse(courseId, markTaken) {
  if (markTaken) {
    takenCourses.add(courseId);
  } else {
    takenCourses.delete(courseId);
    // Cascade remove courses that depended on this one
    cascadeUnmetPrerequisites();
  }
  renderBoard();
}

// Automatically un-take courses if a prerequisite was removed
function cascadeUnmetPrerequisites() {
  let changed = true;
  while (changed) {
    changed = false;
    for (const courseId of takenCourses) {
      const course = programData.courses.find((c) => c.id === courseId);
      if (course && !checkPrerequisites(course).met) {
        takenCourses.delete(courseId);
        changed = true;
      }
    }
  }
}

// Drag-and-drop support between "Taken" and "Available"
function setupDragAndDrop() {
  const dropZones = [
    document.getElementById("list-taken"),
    document.getElementById("list-available")
  ];

  dropZones.forEach((zone) => {
    zone.addEventListener("dragover", (e) => {
      e.preventDefault();
      zone.classList.add("drag-over");
    });

    zone.addEventListener("dragleave", () => {
      zone.classList.remove("drag-over");
    });

    zone.addEventListener("drop", (e) => {
      e.preventDefault();
      zone.classList.remove("drag-over");
      const courseId = e.dataTransfer.getData("text/plain");
      if (zone.dataset.status === "taken") {
        toggleCourse(courseId, true);
      } else if (zone.dataset.status === "available") {
        toggleCourse(courseId, false);
      }
    });
  });

  document.getElementById("reset-btn").addEventListener("click", () => {
    takenCourses.clear();
    renderBoard();
  });
}

// Note attachment modal logic
function openNoteModal(courseId) {
  activeCourseForNote = programData.courses.find((c) => c.id === courseId);
  if (!activeCourseForNote) return;

  document.getElementById("modal-course-title").textContent =
    `${activeCourseForNote.id}: ${activeCourseForNote.title}`;
  document.getElementById("modal-course-prereqs").textContent =
    `Category: ${activeCourseForNote.category}`;
  document.getElementById("course-note-input").value = activeCourseForNote.notes || "";

  document.getElementById("note-modal").classList.remove("hidden");
}

function setupModalEvents() {
  const modal = document.getElementById("note-modal");

  document.getElementById("close-modal").addEventListener("click", () => {
    modal.classList.add("hidden");
  });

  document.getElementById("save-note-btn").addEventListener("click", () => {
    if (activeCourseForNote) {
      activeCourseForNote.notes = document.getElementById("course-note-input").value.trim();
      renderBoard();
    }
    modal.classList.add("hidden");
  });
}

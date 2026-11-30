document.addEventListener("DOMContentLoaded", () => {
  const tableBody = document.getElementById("cmsTableBody");
  const searchInput = document.getElementById("searchInput");
  let cmsList = [];

  // Fetch the external JSON file
  fetch("cms-data.json")
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      return response.json();
    })
    .then((data) => {
      cmsList = data;
      renderTable(cmsList);
    })
    .catch((error) => {
      console.error("Error loading JSON:", error);
      tableBody.innerHTML = `<tr><td colspan="6" style="color: red; text-align: center;">
        Failed to load CMS data. Make sure you are running this via a local server (like VS Code Live Server).
      </td></tr>`;
    });

  // Helper function to create bulleted lists with clickable source links
  function createListCell(items) {
    const td = document.createElement("td");
    const ul = document.createElement("ul");

    items.forEach((item) => {
      const li = document.createElement("li");
      if (item.url) {
        const a = document.createElement("a");
        a.href = item.url;
        a.textContent = item.text;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        li.appendChild(a);
      } else {
        li.textContent = item.text;
      }
      ul.appendChild(li);
    });

    td.appendChild(ul);
    return td;
  }

  // Render rows into the HTML table
  function renderTable(data) {
    tableBody.innerHTML = "";

    data.forEach((cms) => {
      const row = document.createElement("tr");

      // Name column
      const nameCell = document.createElement("td");
      nameCell.innerHTML = `<strong>${cms.Name}</strong>`;
      row.appendChild(nameCell);

      // Remaining columns using the helper function
      row.appendChild(createListCell(cms.Support));
      row.appendChild(createListCell(cms.Technology));
      row.appendChild(createListCell(cms.Capabilities));
      row.appendChild(createListCell(cms.Limitations));
      row.appendChild(createListCell(cms.Examples));

      tableBody.appendChild(row);
    });
  }

  // Interactive DHTML filter
  searchInput.addEventListener("input", (event) => {
    const query = event.target.value.toLowerCase();
    const filteredData = cmsList.filter((cms) =>
      JSON.stringify(cms).toLowerCase().includes(query)
    );
    renderTable(filteredData);
  });
});

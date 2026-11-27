document.addEventListener("DOMContentLoaded", () => {
    const inputBox = document.getElementById("inputBox");
    const listContainer = document.getElementById("listContainer");
    const button = document.getElementById("btn");
    const exportBtn = document.getElementById("exportBtn");
    const importBtn = document.getElementById("importBtn");
    const fileInput = document.getElementById("fileInput");

    getData();

    button.addEventListener("click", () => {
        if (inputBox.value === "") {
            alert("You must write something!");
        } else {
            addTask(inputBox.value);
            inputBox.value = "";
            saveData();
        }
    });

    listContainer.addEventListener("click", (event) => {
        if (event.target.tagName === "LI") {
            event.target.classList.toggle("checked");
            saveData();
        } else if (event.target.tagName === "SPAN") {
            event.target.parentElement.remove();
            saveData();
        }
    });

    exportBtn.addEventListener("click", () => {
        const tasks = getTasksFromDOM();
        const blob = new Blob([tasks.join("\n")], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "tasks.txt";
        a.click();
        URL.revokeObjectURL(url);
    });

    importBtn.addEventListener("click", () => {
        fileInput.click();
    });

    fileInput.addEventListener("change", (event) => {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const tasks = e.target.result.split("\n");
                listContainer.innerHTML = "";
                tasks.forEach(task => addTask(task));
                saveData();
            };
            reader.readAsText(file);
        }
    });

    function addTask(taskText) {
        let li = document.createElement("li");
        li.textContent = taskText;
        let span = document.createElement("span");
        span.textContent = "\u00d7";
        li.appendChild(span);
        listContainer.appendChild(li);
    }

    function getTasksFromDOM() {
        return Array.from(listContainer.getElementsByTagName("li")).map(li => li.firstChild.textContent);
    }

    function saveData() {
        const tasks = getTasksFromDOM();
        localStorage.setItem("data", JSON.stringify(tasks));
    }

    function getData() {
        const savedData = localStorage.getItem("data");
        if (savedData) {
            const tasks = JSON.parse(savedData);
            tasks.forEach(task => addTask(task));
        }
    }
});

function keyPressed(event) {
    if (event.keyCode == 13) {
        document.getElementById("btn").click();
    }
}

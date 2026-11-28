console.log("Options script loaded and running");

document.addEventListener("DOMContentLoaded", () => {
    const fileInput = document.getElementById("file");
    const status = document.getElementById("status");
  
    if (!fileInput) {
      console.error("CRITICAL: Element with ID 'file' was not found!");
      return;
    }
  
    fileInput.addEventListener("change", (event) => {
      console.log("Inside here");
      const file = event.target.files[0];
      if (!file) return;
  
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          await chrome.storage.local.set({ "file": reader.result });
          status.textContent = "File saved successfully!";
          console.log("Stored file content.");
          
            console.log(`File is ${reader.result}`);
        } catch (err) {
          console.error("Storage error:", err);
          status.textContent = "Error saving file.";
        }
      };
      
      reader.readAsText(file);
    });
  });
document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("button").forEach(btn => {
  btn.addEventListener("mouseover", () => {
    btn.classList.add("synthwave");
   
  });
    btn.addEventListener("mouseout", () => {
    btn.classList.remove("synthwave");
    });
    btn.addEventListener("click", () => {
    btn.classList.remove("synthwave");
    });
});

  document.querySelectorAll("select").forEach(select => {
    // hide the native select
    select.style.display = "none";

    // wrapper
    const wrapper = document.createElement("div");
    wrapper.className = "custom-select";

    // display
    const display = document.createElement("div");
    display.className = "custom-select-display";
    display.textContent = select.options[select.selectedIndex]?.text || "";

    // options
    const optionsBox = document.createElement("div");
    optionsBox.className = "custom-select-options";

    [...select.options].forEach((opt, i) => {
      const div = document.createElement("div");
      div.textContent = opt.text;
      div.addEventListener("click", () => {
        select.selectedIndex = i;
        select.dispatchEvent(new Event("change")); // trigger native change
        display.textContent = opt.text;
        optionsBox.style.display = "none";
      });
      optionsBox.appendChild(div);
    });

    display.addEventListener("click", () => {
      const isOpen = optionsBox.style.display === "block";
      document.querySelectorAll(".custom-select-options").forEach(box => box.style.display = "none");
      optionsBox.style.display = isOpen ? "none" : "block";
    });

    wrapper.appendChild(display);
    wrapper.appendChild(optionsBox);
    select.parentNode.insertBefore(wrapper, select);
    wrapper.appendChild(select);
  });

  // close on outside click
  document.addEventListener("click", e => {
    if (!e.target.closest(".custom-select")) {
      document.querySelectorAll(".custom-select-options").forEach(box => box.style.display = "none");
    }
  });
});
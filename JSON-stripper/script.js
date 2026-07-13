(function () {
  const input = document.querySelector("#jsonInput");
  const output = document.querySelector("#jsonOutput");
  const keyList = document.querySelector("#keyList");
  const status = document.querySelector("#status");
  const generateButton = document.querySelector("#generate");
  const copyButton = document.querySelector("#copyOutput");
  const harDefaultsButton = document.querySelector("#harDefaults");
  const checkAllButton = document.querySelector("#checkAll");
  const uncheckAllButton = document.querySelector("#uncheckAll");

  const harDefaultKeys = [
    "log"
  ];

  const harDefaultKeySet = new Set(harDefaultKeys);

  let parsedValue = null;

  function setStatus(message, isError) {
    status.textContent = message;
    status.classList.toggle("error", Boolean(isError));
  }

  function isObject(value) {
    return value && typeof value === "object" && !Array.isArray(value);
  }

  function createCheckbox(path, key) {
    const id = `key-${path.replace(/[^a-z0-9_-]/gi, "-")}`;
    const row = document.createElement("label");
    const checkbox = document.createElement("input");
    const text = document.createElement("span");

    checkbox.type = "checkbox";
    checkbox.value = path;
    checkbox.id = id;
    checkbox.addEventListener("click", (event) => event.stopPropagation());
    text.textContent = key;

    row.append(checkbox, text);
    return row;
  }

  function getRootKeys(value) {
    if (value && typeof value === "object") {
      return Object.keys(value);
    }

    return [];
  }

  function renderKeys(value) {
    keyList.replaceChildren();
    const rootKeys = getRootKeys(value);

    if (!rootKeys.length) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "No object keys found.";
      keyList.append(empty);
      return;
    }

    const fragment = document.createDocumentFragment();

    rootKeys.forEach((key) => {
      const valueAtKey = value[key];

      if (isObject(valueAtKey)) {
        const details = document.createElement("details");
        const summary = document.createElement("summary");
        const childList = document.createElement("div");

        details.className = "key-group";
        childList.className = "child-key-list";
        summary.append(createCheckbox(key, key));

        Object.keys(valueAtKey).forEach((childKey) => {
          childList.append(createCheckbox(`${key}.${childKey}`, childKey));
        });

        details.append(summary, childList);
        fragment.append(details);
      } else {
        fragment.append(createCheckbox(key, key));
      }
    });

    keyList.append(fragment);
  }

  function parseInput() {
    const raw = input.value.trim();

    if (!raw) {
      parsedValue = null;
      renderKeys(null);
      setStatus("", false);
      return;
    }

    try {
      parsedValue = JSON.parse(raw);
      renderKeys(parsedValue);
      setStatus(`${keyList.querySelectorAll("input[type='checkbox']").length} key(s) loaded.`, false);
    } catch (error) {
      parsedValue = null;
      renderKeys(null);
      setStatus(`Invalid JSON: ${error.message}`, true);
    }
  }

  function getSelectedPaths() {
    return Array.from(keyList.querySelectorAll("input[type='checkbox']:checked")).map((checkbox) => checkbox.value);
  }

  function assignPath(result, source, path) {
    const parts = path.split(".");
    const [rootKey, childKey] = parts;

    if (!Object.prototype.hasOwnProperty.call(source, rootKey)) {
      return;
    }

    if (!childKey) {
      result[rootKey] = source[rootKey];
      return;
    }

    if (!isObject(source[rootKey]) || !Object.prototype.hasOwnProperty.call(source[rootKey], childKey)) {
      return;
    }

    if (!isObject(result[rootKey])) {
      result[rootKey] = {};
    }

    result[rootKey][childKey] = source[rootKey][childKey];
  }

  function stripObject(object, selectedPaths) {
    return selectedPaths.reduce((result, path) => {
      if (object && typeof object === "object") {
        assignPath(result, object, path);
      }

      return result;
    }, {});
  }

  function generateOutput() {
    if (!parsedValue) {
      setStatus("Paste valid JSON first.", true);
      return;
    }

    const selectedPaths = getSelectedPaths();

    if (!selectedPaths.length) {
      output.value = "";
      setStatus("Select at least one key.", true);
      return;
    }

    const stripped = stripObject(parsedValue, selectedPaths);

    output.value = JSON.stringify(stripped, null, 2);
    setStatus("Stripped JSON generated.", false);
  }

  function selectHarDefaults() {
    const checkboxes = keyList.querySelectorAll("input[type='checkbox']");
    let selectedCount = 0;

    checkboxes.forEach((checkbox) => {
      checkbox.checked = harDefaultKeySet.has(checkbox.value);
      if (checkbox.checked) {
        selectedCount += 1;
      }
    });

    setStatus(`${selectedCount} HAR default key(s) selected.`, false);
  }

  function setAllKeys(checked) {
    const checkboxes = keyList.querySelectorAll("input[type='checkbox']");

    checkboxes.forEach((checkbox) => {
      checkbox.checked = checked;
    });

    setStatus(`${checked ? "Checked" : "Unchecked"} ${checkboxes.length} key(s).`, false);
  }

  async function copyOutput() {
    if (!output.value) {
      setStatus("Nothing to copy yet.", true);
      return;
    }

    try {
      await navigator.clipboard.writeText(output.value);
      setStatus("Copied.", false);
    } catch (error) {
      output.select();
      document.execCommand("copy");
      setStatus("Copied.", false);
    }
  }

  input.addEventListener("input", parseInput);
  generateButton.addEventListener("click", generateOutput);
  copyButton.addEventListener("click", copyOutput);
  harDefaultsButton.addEventListener("click", selectHarDefaults);
  checkAllButton.addEventListener("click", () => setAllKeys(true));
  uncheckAllButton.addEventListener("click", () => setAllKeys(false));
})();

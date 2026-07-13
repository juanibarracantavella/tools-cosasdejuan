(function () {
  const input = document.querySelector("#jsonInput");
  const output = document.querySelector("#jsonOutput");
  const keyList = document.querySelector("#keyList");
  const status = document.querySelector("#status");
  const generateButton = document.querySelector("#generate");
  const copyButton = document.querySelector("#copyOutput");
  const harDefaultsButton = document.querySelector("#harDefaults");

  const harDefaultKeys = [
    "pageref",
    "startedDateTime",
    "time",
    "request",
    "response",
    "cache",
    "timings",
    "serverIPAddress",
    "connection"
  ];

  const harDefaultKeySet = new Set(harDefaultKeys);

  let parsedValue = null;
  let availableKeys = [];
  let parseMode = "object";

  function setStatus(message, isError) {
    status.textContent = message;
    status.classList.toggle("error", Boolean(isError));
  }

  function getFirstLevelSource(value) {
    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      value.log &&
      typeof value.log === "object" &&
      Array.isArray(value.log.entries)
    ) {
      parseMode = "har";
      return value.log.entries.find((item) => item && typeof item === "object" && !Array.isArray(item)) || {};
    }

    if (Array.isArray(value)) {
      parseMode = "array";
      return value.find((item) => item && typeof item === "object" && !Array.isArray(item)) || null;
    }

    if (value && typeof value === "object") {
      parseMode = "object";
      return value;
    }

    return null;
  }

  function renderKeys(keys) {
    keyList.replaceChildren();

    if (!keys.length) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "No first-level object keys found.";
      keyList.append(empty);
      return;
    }

    const fragment = document.createDocumentFragment();

    keys.forEach((key) => {
      const id = `key-${key.replace(/[^a-z0-9_-]/gi, "-")}`;
      const row = document.createElement("label");
      const checkbox = document.createElement("input");
      const text = document.createElement("span");

      checkbox.type = "checkbox";
      checkbox.value = key;
      checkbox.id = id;
      text.textContent = key;

      row.append(checkbox, text);
      fragment.append(row);
    });

    keyList.append(fragment);
  }

  function parseInput() {
    const raw = input.value.trim();

    if (!raw) {
      parsedValue = null;
      availableKeys = [];
      parseMode = "object";
      renderKeys([]);
      setStatus("", false);
      return;
    }

    try {
      parsedValue = JSON.parse(raw);
      const source = getFirstLevelSource(parsedValue);
      availableKeys = parseMode === "har" && !Object.keys(source || {}).length
        ? harDefaultKeys
        : source ? Object.keys(source) : [];
      renderKeys(availableKeys);
      setStatus(`${availableKeys.length} key(s) loaded${parseMode === "har" ? " from HAR entries" : ""}.`, false);
    } catch (error) {
      parsedValue = null;
      availableKeys = [];
      parseMode = "object";
      renderKeys([]);
      setStatus(`Invalid JSON: ${error.message}`, true);
    }
  }

  function getSelectedKeys() {
    return Array.from(keyList.querySelectorAll("input[type='checkbox']:checked")).map((checkbox) => checkbox.value);
  }

  function stripObject(object, selectedKeys) {
    return selectedKeys.reduce((result, key) => {
      if (Object.prototype.hasOwnProperty.call(object, key)) {
        result[key] = object[key];
      }

      return result;
    }, {});
  }

  function generateOutput() {
    if (!parsedValue) {
      setStatus("Paste valid JSON first.", true);
      return;
    }

    const selectedKeys = getSelectedKeys();

    if (!selectedKeys.length) {
      output.value = "";
      setStatus("Select at least one key.", true);
      return;
    }

    let stripped;

    if (parseMode === "har") {
      stripped = {
        ...parsedValue,
        log: {
          ...parsedValue.log,
          entries: parsedValue.log.entries.map((item) => (
            item && typeof item === "object" && !Array.isArray(item)
              ? stripObject(item, selectedKeys)
              : item
          ))
        }
      };
    } else if (Array.isArray(parsedValue)) {
      stripped = parsedValue.map((item) => (
        item && typeof item === "object" && !Array.isArray(item)
          ? stripObject(item, selectedKeys)
          : item
      ));
    } else {
      stripped = stripObject(parsedValue, selectedKeys);
    }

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
})();

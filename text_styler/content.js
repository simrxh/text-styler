
(() => {
    // Prevent duplicate toolbars
    if (document.getElementById("textstyler-toolbar")) return;

    // Create toolbar
    const toolbar = document.createElement("div");
    toolbar.id = "textstyler-toolbar";

    toolbar.innerHTML = `
        <button data-command="bold" title="Bold"><b>B</b></button>
        <button data-command="italic" title="Italic"><i>I</i></button>
        <button data-command="underline" title="Underline"><u>U</u></button>
        <button data-command="strike" title="Strikethrough"><s>S</s></button>

        <span class="ts-divider"></span>

        <select id="fontStyle" title="Font family">
            <option value="">Font</option>
            <option value="Arial">Arial</option>
            <option value="Calibri">Calibri</option>
            <option value="Cambria">Cambria</option>
            <option value="Georgia">Georgia</option>
            <option value="Times New Roman">Times New Roman</option>
            <option value="Courier New">Courier New</option>
            <option value="Verdana">Verdana</option>
            <option value="Tahoma">Tahoma</option>
            <option value="Trebuchet MS">Trebuchet MS</option>
            <option value="Garamond">Garamond</option>
            <option value="Impact">Impact</option>
            <option value="Palatino Linotype">Palatino</option>
        </select>

        <select id="fontSize" title="Font size">
            <option value="">Size</option>
            <option value="12px">12</option>
            <option value="14px">14</option>
            <option value="16px">16</option>
            <option value="18px">18</option>
            <option value="20px">20</option>
            <option value="24px">24</option>
            <option value="28px">28</option>
            <option value="32px">32</option>
        </select>

        <input type="color" id="textColor" title="Text colour">

        <span class="ts-divider"></span>

        <button id="clearFormat" title="Clear formatting">Clear</button>
    `;

    document.body.appendChild(toolbar);

    // Save selected text
    let savedRange = null;
    let editableRoot = null;

    // Find the contenteditable parent
    function getEditableRoot(node) {
        let element = node?.nodeType === Node.TEXT_NODE
            ? node.parentElement
            : node;

        while (element && element !== document.body) {
            if (element.isContentEditable) return element;
            element = element.parentElement;
        }

        return null;
    }

    // Save current selection
    function saveSelection() {
        const selection = window.getSelection();

        if (!selection || selection.isCollapsed) return false;

        const startRoot = getEditableRoot(selection.anchorNode);
        const endRoot = getEditableRoot(selection.focusNode);

        if (!startRoot || startRoot !== endRoot) return false;

        savedRange = selection.getRangeAt(0).cloneRange();
        editableRoot = startRoot;

        return true;
    }

    // Restore selection
    function restoreSelection() {
        if (
            !savedRange ||
            !editableRoot ||
            !editableRoot.isConnected
        ) {
            return false;
        }

        const selection = window.getSelection();

        selection.removeAllRanges();
        selection.addRange(savedRange);

        return true;
    }

    // Position toolbar
    function positionToolbar() {
        if (!savedRange) return;

        toolbar.style.display = "flex";

        const rect = savedRange.getBoundingClientRect();

        const width = toolbar.offsetWidth;
        const height = toolbar.offsetHeight;

        let left = Math.max(
            8,
            Math.min(rect.left, window.innerWidth - width - 8)
        );

        let top = rect.bottom + 10;

        if (top + height > window.innerHeight - 8) {
            top = rect.top - height - 10;
        }

        top = Math.max(8, top);

        toolbar.style.left = `${left}px`;
        toolbar.style.top = `${top}px`;
    }

    // Detect selected editable text
    function handleSelection() {
        const selection = window.getSelection();

        if (!selection || selection.isCollapsed) {
            toolbar.style.display = "none";
            return;
        }

        if (!saveSelection()) {
            toolbar.style.display = "none";
            return;
        }

        positionToolbar();
    }

    document.addEventListener("mouseup", event => {
        if (toolbar.contains(event.target)) return;
        handleSelection();
    });

    document.addEventListener("keyup", event => {
        if (toolbar.contains(event.target)) return;
        handleSelection();
    });

    // Find selected portions of text nodes
    function getSelectedTextNodes(range) {
        const walker = document.createTreeWalker(
            editableRoot,
            NodeFilter.SHOW_TEXT
        );

        const nodes = [];

        while (walker.nextNode()) {
            const node = walker.currentNode;

            if (!node.nodeValue.length) continue;
            if (!range.intersectsNode(node)) continue;

            // Ignore whitespace-only selections
            if (!node.nodeValue.trim()) continue;

            let start = node === range.startContainer
                ? range.startOffset
                : 0;

            let end = node === range.endContainer
                ? range.endOffset
                : node.length;

            start = Math.max(0, start);
            end = Math.min(node.length, end);

            if (end > start) {
                nodes.push({ node, start, end });
            }
        }

        return nodes;
    }

    // Apply formatting without execCommand
    function applyFormatting(styles) {
        if (!restoreSelection()) return;

        const range = window.getSelection().getRangeAt(0).cloneRange();

        const selectedNodes = getSelectedTextNodes(range);

        if (!selectedNodes.length) return;

        let firstWrapper = null;
        let lastWrapper = null;

        selectedNodes.forEach(({ node, start, end }) => {
            // Split text around the selected section
            if (end < node.length) {
                node.splitText(end);
            }

            const selectedText = start > 0
                ? node.splitText(start)
                : node;

            // Wrap selected text in a styled span
            const wrapper = document.createElement("span");

            Object.assign(wrapper.style, styles);

            selectedText.parentNode.insertBefore(
                wrapper,
                selectedText
            );

            wrapper.appendChild(selectedText);

            if (!firstWrapper) firstWrapper = wrapper;
            lastWrapper = wrapper;
        });

        // Restore selection around formatted text
        if (firstWrapper && lastWrapper) {
            const newRange = document.createRange();

            newRange.setStartBefore(firstWrapper);
            newRange.setEndAfter(lastWrapper);

            const selection = window.getSelection();

            selection.removeAllRanges();
            selection.addRange(newRange);

            savedRange = newRange.cloneRange();
            positionToolbar();
        }
    }

    // Formatting buttons
    toolbar.addEventListener("mousedown", event => {
        if (event.target.closest("button")) {
            event.preventDefault();
        }
    });

    toolbar.addEventListener("click", event => {
        const button = event.target.closest("[data-command]");

        if (!button) return;

        const commands = {
            bold: { fontWeight: "bold" },
            italic: { fontStyle: "italic" },
            underline: { textDecoration: "underline" },
            strike: { textDecoration: "line-through" }
        };

        applyFormatting(commands[button.dataset.command]);
    });

    // Font family
    toolbar.querySelector("#fontStyle").addEventListener(
        "change",
        event => {
            if (!event.target.value) return;

            applyFormatting({
                fontFamily: event.target.value
            });

            event.target.value = "";
        }
    );

    // Font size
    toolbar.querySelector("#fontSize").addEventListener(
        "change",
        event => {
            if (!event.target.value) return;

            applyFormatting({
                fontSize: event.target.value
            });

            event.target.value = "";
        }
    );

    // Text colour
    toolbar.querySelector("#textColor").addEventListener(
        "input",
        event => {
            applyFormatting({
                color: event.target.value
            });
        }
    );

    // Clear formatting on selected text
    toolbar.querySelector("#clearFormat").addEventListener(
        "click",
        () => {
            applyFormatting({
                fontWeight: "normal",
                fontStyle: "normal",
                textDecoration: "none",
                fontFamily: "inherit",
                fontSize: "inherit",
                color: "inherit"
            });
        }
    );

    // Keyboard shortcuts
    document.addEventListener("keydown", event => {
        if (!(event.ctrlKey || event.metaKey)) return;

        const shortcuts = {
            b: { fontWeight: "bold" },
            i: { fontStyle: "italic" },
            u: { textDecoration: "underline" }
        };

        const styles = shortcuts[event.key.toLowerCase()];

        if (!styles) return;

        const selection = window.getSelection();

        if (!selection || selection.isCollapsed) return;

        if (
            !getEditableRoot(selection.anchorNode) ||
            getEditableRoot(selection.anchorNode) !==
            getEditableRoot(selection.focusNode)
        ) {
            return;
        }

        event.preventDefault();

        saveSelection();
        applyFormatting(styles);
    });

})();

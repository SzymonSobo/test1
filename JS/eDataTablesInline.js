/**
 * Tryb edycji bezpośrednio w komórkach tabeli.
 * Włączany przez editMode: 'inline'.
 *
 * Kolumny text i number są edytowane jako contenteditable,
 * date, select i checkbox jako kontrolki formularza w komórce.
 * Enter zatwierdza, Escape cofa zmianę.
 */
window.eDataTablesInline = window.eDataTablesInline || {

    /** Renderuje edytowalną komórkę. */
    renderEditor(table, column, value, row) {
        const tools = window.tools;
        const placeholder = column.placeholder ? ` data-placeholder="${tools.escapeHtml(column.placeholder)}"` : '';

        switch (column.type) {
            case 'number': {
                const text = tools.escapeHtml(tools.formatNumber(value, column.decimals));
                return `<div class="edt-ce edt-ce-number" contenteditable="true" spellcheck="false"${placeholder}>${text}</div>`;
            }
            case 'date':
                return `<input type="date" class="edt-input edt-input-date" value="${tools.escapeHtml(tools.toIsoDate(value))}">`;
            case 'select': {
                const options = tools.normalizeOptions(tools.callIfFunction(column.options, row, table));
                const current = tools.isEmpty(value) ? '' : String(value);
                if (current !== '' && !options.some((option) => option.value === current)) {
                    options.push({ value: current, label: current });
                }
                const optionsHtml = ['<option value=""></option>']
                    .concat(options.map((option) => `<option value="${tools.escapeHtml(option.value)}" ${option.value === current ? 'selected' : ''}>${tools.escapeHtml(option.label)}</option>`))
                    .join('');
                return `<select class="edt-input edt-input-select">${optionsHtml}</select>`;
            }
            case 'checkbox': {
                const checked = String(value) === String(column.checkedValue) ? 'checked' : '';
                return `<input type="checkbox" class="edt-input edt-input-check" ${checked}>`;
            }
            case 'html':
                return table.renderReadOnly(column, value, row);
            default:
                return `<div class="edt-ce edt-ce-text" contenteditable="true" spellcheck="false"${placeholder}>${tools.escapeHtml(value)}</div>`;
        }
    },

    /** Podpina zdarzenia edycji w komórkach. */
    bindEvents(table, $container, ns) {
        $container.on(`focusin${ns}`, '.edt-ce', (event) => {
            const element = event.currentTarget;
            element._edtOriginal = element.textContent;
            element.classList.add('edt-editing');
        });
        $container.on(`keydown${ns}`, '.edt-ce', (event) => this.onKeyDown(table, event));
        $container.on(`input${ns}`, '.edt-ce', (event) => this.onInput(table, event));
        $container.on(`paste${ns}`, '.edt-ce', (event) => this.onPaste(table, event));
        $container.on(`focusout${ns}`, '.edt-ce', (event) => {
            const element = event.currentTarget;
            element.classList.remove('edt-editing');
            this.commit(table, element, element.textContent, true);
        });

        $container.on(`change${ns}`, '.edt-input-select, .edt-input-date', (event) => {
            event.currentTarget._edtPendingRender = true;
            this.commit(table, event.currentTarget, event.currentTarget.value, false);
        });
        $container.on(`change${ns}`, '.edt-input-check', (event) => {
            this.commit(table, event.currentTarget, event.currentTarget.checked, true);
        });
        $container.on(`focusout${ns}`, '.edt-input', (event) => {
            const element = event.currentTarget;
            if (!element._edtPendingRender) return;
            element._edtPendingRender = false;
            const td = element.closest('td');
            if (td && table.api) table.api.cell(td).invalidate();
        });
    },

    /** Ustawia focus w pierwszej edytowalnej komórce wiersza. */
    focusRow(table, rowApi) {
        const editable = jQuery(rowApi.node()).find('.edt-ce, .edt-input').get(0);
        if (editable) editable.focus();
    },

    /** Obsługuje klawisze w edytowanej komórce. */
    onKeyDown(table, event) {
        const element = event.currentTarget;
        const context = table.getCellContext(element);
        if (!context) return;
        const { column } = context;

        if (event.key === 'Enter') {
            event.preventDefault();
            element.blur();
            return;
        }
        if (event.key === 'Escape') {
            event.preventDefault();
            element.textContent = element._edtOriginal ?? element.textContent;
            element.blur();
            return;
        }
        if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;

        const text = element.textContent;
        const selected = window.tools.selectedTextLength();

        if (column.type === 'number') {
            const allowDecimal = column.decimals === null || column.decimals > 0;
            const allowNegative = column.min === null || column.min < 0;
            const hasSeparator = /[.,]/.test(text) && selected === 0;

            if (/\d/.test(event.key)) return;
            if ((event.key === ',' || event.key === '.') && allowDecimal && !hasSeparator) return;
            if (event.key === '-' && allowNegative && !text.includes('-')) return;
            event.preventDefault();
            return;
        }
        if (column.maxLength && text.length - selected >= column.maxLength) event.preventDefault();
    },

    /** Czyści wartość wprowadzoną spoza klawiatury. */
    onInput(table, event) {
        const element = event.currentTarget;
        const context = table.getCellContext(element);
        if (!context) return;
        const { column } = context;
        const text = element.textContent;
        let cleaned = text;

        if (column.type === 'number') cleaned = text.replace(/[^\d.,-]/g, '');
        if (column.type === 'text' && column.maxLength && text.length > column.maxLength) {
            cleaned = text.substring(0, column.maxLength);
        }
        if (cleaned !== text) {
            element.textContent = cleaned;
            window.tools.placeCaretAtEnd(element);
        }
    },

    /** Obsługuje wklejanie do komórki. */
    onPaste(table, event) {
        event.preventDefault();
        const element = event.currentTarget;
        const context = table.getCellContext(element);
        if (!context) return;
        const { column } = context;
        const clipboard = (event.originalEvent || event).clipboardData;
        let text = clipboard ? clipboard.getData('text/plain') : '';
        text = text.replace(/[\r\n\t]+/g, ' ').trim();

        if (column.type === 'number') text = text.replace(/[^\d.,-]/g, '');
        if (column.type === 'text' && column.maxLength) {
            const free = column.maxLength - (element.textContent.length - window.tools.selectedTextLength());
            text = text.substring(0, Math.max(0, free));
        }
        if (!document.execCommand || !document.execCommand('insertText', false, text)) {
            element.textContent += text;
            window.tools.placeCaretAtEnd(element);
        }
    },

    /** Zatwierdza wartość komórki. */
    commit(table, element, rawValue, renderOwnCell) {
        const context = table.getCellContext(element);
        if (!context) return;
        const { column, row, cellApi, rowIndex } = context;

        const parsed = table.parseCellValue(column, rawValue);
        if (!parsed.ok) {
            window.tools.notify('error', parsed.message, 5);
            cellApi.invalidate();
            return;
        }
        if (table.isSameValue(column, row[column.data], parsed.value)) {
            if (renderOwnCell) cellApi.invalidate();   // normalizacja formatu, np. "5" -> "5,00"
            return;
        }
        table.applyRowChange(rowIndex, column.data, parsed.value, renderOwnCell);
    }
};

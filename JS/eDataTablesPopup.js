/**
 * eDataTablesPopup - tryb edycji w oknie popup zbudowanym z sekcji formularza
 * (jak w procesie Zarządzanie Cenami).
 * Włączany przez editMode: 'popup' i ustawienia w opcji popup:
 *
 *   popup: {
 *       section:    'sItemEdit',                       // sekcja formularza z polami edycji
 *       fields:     { Name: 'EditName', Price: 'EditPrice' },   // kolumna -> pole formularza
 *       titleAdd:   'Nowa pozycja',
 *       titleEdit:  'Edycja pozycji',
 *       validate:   true,                              // eVali.validateContainer(section)
 *       editButton: true,                              // przycisk "Edytuj" w kolumnie akcji
 *       dblClick:   true,                              // edycja po podwójnym kliknięciu
 *       options:    { resizable: false },              // dodatkowe opcje ePopUp.dialogContainer
 *       beforeOpen: (row, table) => {},                // row = null przy dodawaniu
 *       beforeSave: (values, row, table) => true       // false zostawia okno otwarte
 *   }
 *
 * Wiersz w tabeli jest tylko do odczytu, zmiany idą przez pola sekcji,
 * więc działa walidacja JobRouter, listy select2 i kalkulacje na polach.
 */
window.eDataTablesPopup = window.eDataTablesPopup || {

    DEFAULT_POPUP: {
        section:    '',
        fields:     {},
        titleAdd:   'Nowy wiersz',
        titleEdit:  'Edycja wiersza',
        validate:   true,
        editButton: true,
        dblClick:   true,
        options:    {},
        beforeOpen: null,
        beforeSave: null
    },

    /** Zwraca ustawienia popupu tabeli. */
    getSettings(table) {
        const settings = Object.assign({}, this.DEFAULT_POPUP, table.cfg.popup || {});
        if (!settings.section) console.error(`eDataTablesPopup[${table.name}]: brak popup.section.`);
        return settings;
    },

    /** Dodaje przycisk "Edytuj" do kolumny akcji. */
    getActions(table) {
        if (table.readOnly || !this.getSettings(table).editButton) return [];
        return [{
            label: 'Edytuj',
            icon: 'jr-icon-edit',
            className: 'edt-action-edit',
            visible: (row) => this.isRowEditable(table, row),
            onClick: (row) => this.open(table, row)
        }];
    },

    /** Podpina podwójne kliknięcie w wiersz. */
    bindEvents(table, $container, ns) {
        if (table.readOnly || !this.getSettings(table).dblClick) return;
        $container.on(`dblclick${ns}`, 'tbody tr', (event) => {
            if (jQuery(event.target).closest('input, select, textarea, button').length) return;
            const row = table.api.row(event.currentTarget).data();
            if (row && this.isRowEditable(table, row)) this.open(table, row);
        });
    },

    /** Otwiera popup dodawania nowego wiersza. */
    add(table) {
        this.open(table, null);
    },

    /** Sprawdza, czy w wierszu jest choć jedno pole do edycji. */
    isRowEditable(table, row) {
        if (table.readOnly) return false;
        const fields = this.getSettings(table).fields;
        return Object.keys(fields).some((field) => {
            const column = table.columnsByField.get(field);
            return column && table.isCellEditable(column, row);
        });
    },

    /** Otwiera popup dla wiersza (row = null przy dodawaniu). */
    open(table, row) {
        const settings = this.getSettings(table);
        if (!window.ePopUp || typeof window.ePopUp.dialogContainer !== 'function') {
            console.error('eDataTablesPopup: brak ePopUp.dialogContainer.');
            return;
        }
        const source = row || table.buildNewRow();
        if (typeof settings.beforeOpen === 'function') settings.beforeOpen(row, table);
        this.fillFields(table, settings, source);

        const title = row ? settings.titleEdit : settings.titleAdd;
        const options = Object.assign({ title }, settings.options);
        window.ePopUp.dialogContainer(settings.section, () => this.save(table, settings, row), options);
    },

    /** Wpisuje wartości wiersza do pól sekcji. */
    fillFields(table, settings, row) {
        Object.entries(settings.fields).forEach(([field, formField]) => {
            const column = table.columnsByField.get(field);
            let value = row[field];
            if (column && column.type === 'checkbox') value = String(value) === String(column.checkedValue) ? 1 : 0;
            if (column && column.type === 'number') value = window.tools.formatNumber(value, column.decimals);
            jr_set_value(formField, window.tools.isEmpty(value) ? '' : value);
        });
    },

    /** Czyta wartości z pól sekcji. Zwraca null przy błędzie. */
    readFields(table, settings) {
        const values = {};
        for (const [field, formField] of Object.entries(settings.fields)) {
            const column = table.columnsByField.get(field);
            const raw = jr_get_value(formField);
            if (!column) {
                values[field] = raw;
                continue;
            }
            const parsed = table.parseCellValue(column, raw);
            if (!parsed.ok) {
                window.tools.notify('error', parsed.message, 5);
                return null;
            }
            values[field] = parsed.value;
        }
        return values;
    },

    /** Zatwierdza popup. Zwraca false, aby zostawić okno otwarte. */
    save(table, settings, row) {
        if (settings.validate && window.eVali && !window.eVali.validateContainer(settings.section)) return false;
        const values = this.readFields(table, settings);
        if (!values) return false;
        if (typeof settings.beforeSave === 'function' && settings.beforeSave(values, row, table) === false) return false;

        if (row) {
            this.updateRow(table, row, values);
        } else {
            table.addRow(values, { focus: false });
        }
        return true;
    },

    /** Zapisuje zmienione pola wiersza z wywołaniem onChange. */
    updateRow(table, row, values) {
        const key = table.cfg.rowId;
        const rowApi = table.findRowApi(row[key]);
        if (!rowApi) return;
        const changed = Object.keys(values).filter((field) => {
            const column = table.columnsByField.get(field);
            return column ? !table.isSameValue(column, row[field], values[field]) : row[field] !== values[field];
        });
        if (!changed.length) return;

        const oldValues = {};
        changed.forEach((field) => { oldValues[field] = row[field]; });
        table.updateRow(row[key], values, { redraw: false });

        if (typeof table.cfg.onChange === 'function') {
            changed.forEach((field) => table.cfg.onChange({
                row, field, value: row[field], oldValue: oldValues[field],
                column: table.columnsByField.get(field), instance: table
            }));
            table.applyComputed(row);
            rowApi.invalidate();
            if (rowApi.node()) table.applyRowState(rowApi.node(), row);
            table.afterDataChange();
        }
        table.api.draw(false);
    }
};

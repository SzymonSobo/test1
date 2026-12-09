/**
 * Silnik edytowalnej tabeli DataTables.
 * Edycję dostarcza skrypt trybu wskazany w editMode: "eDataTablesInline" lub "eDataTablesPopup".
 */
window.eDataTables = window.eDataTables || {

    /** Tłumaczenia DataTables. */
    LANG_PL: Object.freeze({
        processing:     'Przetwarzanie...',
        search:         'Szukaj:',
        lengthMenu:     'Pokaż _MENU_ pozycji',
        info:           'Pozycje od _START_ do _END_ z _TOTAL_',
        infoEmpty:      'Brak pozycji',
        infoFiltered:   '(filtrowanie spośród _MAX_ pozycji)',
        infoPostFix:    '',
        loadingRecords: 'Wczytywanie...',
        zeroRecords:    'Nie znaleziono pasujących pozycji',
        emptyTable:     'Brak danych w tabeli',
        paginate: { first: 'Pierwsza', previous: 'Poprzednia', next: 'Następna', last: 'Ostatnia' }
    }),

    /** Dostępne typy kolumn. */
    COLUMN_TYPES: Object.freeze(['text', 'number', 'date', 'select', 'checkbox', 'html']),

    /** Domyślna konfiguracja tabeli. */
    DEFAULT_CONFIG: Object.freeze({
        name:           '',          // unikalna nazwa instancji (wymagane)
        container:      '',          // nazwa elementu Description, w którym powstanie tabela (wymagane)
        sourceField:    '',          // pole (Hidden) z danymi JSON: wejście i wyjście
        tableId:        '',          // id elementu <table>; domyślnie "edt_" + name
        rowId:          'row_id',    // nazwa pola z unikalnym identyfikatorem wiersza
        columns:        [],          // definicje kolumn (wymagane)
        groupHeaders:   null,        // [{ title: 'Grupa', span: 3 }, ...] - nagłówki grupowe
        data:           null,        // dane startowe (tablica) zamiast sourceField

        editMode:       'inline',    // inline (skrypt eDataTablesInline) | popup (skrypt eDataTablesPopup) | none
        popup:          null,        // ustawienia trybu popup, patrz eDataTablesPopup
        readOnly:       false,       // true | false | function(instance) => boolean
        rowEditable:    null,        // function(row) => boolean; false blokuje edycję wiersza

        add:            true,        // przycisk "Dodaj wiersz"
        remove:         true,        // przycisk "Usuń zaznaczone"
        select:         null,        // kolumna zaznaczania; domyślnie = remove
        filters:        true,        // filtry w nagłówkach kolumn
        resetButton:    true,        // przycisk "Wyczyść filtry"
        confirmRemove:  true,        // potwierdzenie przed usunięciem

        paging:         true,
        pageLength:     50,
        lengthMenu:     [[25, 50, 100, -1], [25, 50, 100, 'Wszystkie']],
        ordering:       true,
        order:          null,        // [['NazwaPola', 'asc'], ...] - po nazwie pola, nie po indeksie
        info:           true,

        autoSync:       true,        // zapis do sourceField po każdej zmianie
        normalizeOnLoad: true,       // konwersja liczb zapisanych jako tekst przy wczytaniu
        newRow:         null,        // function(instance) => obiekt z wartościami domyślnymi
        rowFilter:      null,        // function(row) => boolean; false ukrywa wiersz na stałe
        rowClass:       null,        // function(row) => 'klasa-css'
        actions:        [],          // [{ name, label, icon, title, className, visible(row), onClick(row, inst) }]
        actionsTitle:   'Akcje',
        actionsWidth:   null,

        tableClass:     'jr-default-table jr-dialog-form-table edt-table',
        language:       null,        // nadpisania tłumaczeń DataTables
        dataTableOptions: null,      // dodatkowe opcje przekazywane wprost do DataTable()

        onInit:         null,        // function(instance)
        onChange:       null,        // function({ row, field, value, oldValue, column, instance })
        onAdd:          null,        // function(row, instance)
        beforeRemove:   null,        // function(rows, instance) => false przerywa usuwanie
        onRemove:       null,        // function(rows, instance)
        onRowDblClick:  null,        // function(row, instance, event)
        onDraw:         null         // function(instance)
    }),

    /** Domyślna konfiguracja kolumny. */
    DEFAULT_COLUMN: Object.freeze({
        data:           '',          // nazwa pola w obiekcie wiersza (wymagane)
        title:          '',          // nagłówek (może zawierać HTML)
        type:           'text',      // text | number | date | select | checkbox | html
        editable:       true,        // true | false | function(row) => boolean
        required:       false,
        visible:        true,        // true | false | function(instance) => boolean
        width:          null,        // liczba (px) lub tekst CSS
        className:      '',
        orderable:      true,
        filter:         true,        // true | false | 'text' | 'number' | 'date' | 'list'
        default:        undefined,   // wartość domyślna dla nowego wiersza
        maxLength:      null,        // text
        decimals:       2,           // number: liczba miejsc po przecinku (null = bez zaokrąglania)
        min:            null,        // number
        max:            null,        // number
        options:        null,        // select/list: ['A', 'B'] lub [{ value, label }]
        checkedValue:   'TAK',       // checkbox
        uncheckedValue: 'NIE',       // checkbox
        compute:        null,        // function(row) => wartość (kolumna wyliczana, tylko do odczytu)
        render:         null,        // function(value, row, instance) => HTML (własny widok komórki)
        placeholder:    ''
    }),

    /** Zarejestrowane tabele. */
    instances: {},

    /** Tworzy tabelę z konfiguracji. */
    create(config) {
        this.bindGlobalEvents();
        if (config && this.instances[config.name]) this.instances[config.name].destroy();
        const instance = Object.create(this.instance);
        instance.setup(config);
        this.instances[instance.name] = instance;
        return instance.init();
    },

    /** Zwraca tabelę o podanej nazwie. */
    get(name) {
        return this.instances[name] || null;
    },

    /** Usuwa tabelę o podanej nazwie. */
    destroy(name) {
        const instance = this.instances[name];
        if (!instance) return;
        instance.destroy();
        delete this.instances[name];
    },

    /** Zapisuje wszystkie tabele. */
    saveAll() {
        Object.values(this.instances).forEach((instance) => instance.save());
        return true;
    },

    /** Waliduje wszystkie tabele. */
    validateAll({ notify = true } = {}) {
        let valid = true;
        Object.values(this.instances).forEach((instance) => {
            if (instance.readOnly) return;
            if (instance.validate({ notify }).length) valid = false;
        });
        return valid;
    },

    /** Podpina zdarzenia wspólne dla wszystkich tabel. */
    bindGlobalEvents() {
        if (this.globalEventsBound) return;
        jQuery(document).on('change.edtGlobal', '.edt-f-toggle-all', (event) => {
            jQuery(event.currentTarget).closest('.edt-filter-body').find('.edt-f-options input[type="checkbox"]')
                .prop('checked', event.currentTarget.checked);
        });
        this.globalEventsBound = true;
    },

    /** Metody pojedynczej tabeli. Każda tabela to Object.create(instance) z własnymi danymi. */
    instance: {

        /** Przygotowuje tabelę z konfiguracji. */
        setup(config) {
            this.cfg = Object.assign({}, window.eDataTables.DEFAULT_CONFIG, config);
            this.validateConfig();

            this.name = this.cfg.name;
            this.tableId = this.cfg.tableId || `edt_${String(this.name).replace(/[^A-Za-z0-9_]/g, '_')}`;
            this.tableSelector = `#${this.tableId}`;
            this.containerSelector = `#${this.cfg.container}`;
            this.ns = `.edt_${this.tableId}`;

            this.columns = this.cfg.columns.map((column) => Object.assign({}, window.eDataTables.DEFAULT_COLUMN, column));
            this.columnsByField = new Map(this.columns.map((column) => [column.data, column]));

            this.api = null;
            this.readOnly = false;
            this.selectedIds = new Set();
            this.filterState = {};
            this.dtColumnMap = [];     // indeks kolumny DataTables -> definicja kolumny | 'select' | 'actions'
            this.searchFn = null;
        },

        /** Sprawdza poprawność konfiguracji. */
        validateConfig() {
            const cfg = this.cfg;
            if (!cfg.name) throw new Error('eDataTables: brak "name" w konfiguracji.');
            if (!cfg.container) throw new Error(`eDataTables[${cfg.name}]: brak "container" w konfiguracji.`);
            if (!Array.isArray(cfg.columns) || cfg.columns.length === 0) {
                throw new Error(`eDataTables[${cfg.name}]: brak definicji kolumn.`);
            }
            cfg.columns.forEach((column, index) => {
                if (!column.data) throw new Error(`eDataTables[${cfg.name}]: kolumna nr ${index} nie ma "data".`);
                if (column.type && !window.eDataTables.COLUMN_TYPES.includes(column.type)) {
                    throw new Error(`eDataTables[${cfg.name}]: nieznany typ kolumny "${column.type}" (${column.data}).`);
                }
            });
        },

        /* CYKL ŻYCIA */

        /** Tworzy tabelę z podanych danych lub z pola sourceField. */
        init(data) {
            const $container = jQuery(this.containerSelector);
            if (!$container.length) {
                console.error(`eDataTables[${this.name}]: nie znaleziono elementu ${this.containerSelector}.`);
                return this;
            }

            this.readOnly = !!window.tools.callIfFunction(this.cfg.readOnly, this);
            this.editor = this.resolveEditor();
            this.actions = ((this.editor && this.editor.getActions) ? this.editor.getActions(this) : [])
                .concat(Array.isArray(this.cfg.actions) ? this.cfg.actions : []);
            this.features = {
                add:     !this.readOnly && !!this.cfg.add,
                remove:  !this.readOnly && !!this.cfg.remove,
                select:  this.cfg.select == null ? (!this.readOnly && !!this.cfg.remove) : !!this.cfg.select,
                filters: !!this.cfg.filters,
                actions: this.actions.length > 0
            };

            const rows = this.prepareRows(data !== undefined ? data : (this.cfg.data || this.readSourceField()));

            this.destroyDataTable();
            this.selectedIds.clear();
            this.filterState = {};

            const $table = this.buildTableElement();
            $container.empty().append($table);

            this.registerSearchFunction();
            this.api = null;
            this.api = $table.DataTable(this.buildDataTableOptions(rows));
            this.bindEvents();

            return this;
        },

        /** Zwraca moduł edycji wskazany w editMode. */
        resolveEditor() {
            const modules = { inline: 'eDataTablesInline', popup: 'eDataTablesPopup' };
            const moduleName = modules[this.cfg.editMode];
            if (!moduleName) return null;
            if (!window[moduleName]) {
                console.error(`eDataTables[${this.name}]: brak skryptu ${moduleName} dla editMode "${this.cfg.editMode}".`);
                return null;
            }
            return window[moduleName];
        },

        /** Usuwa tabelę i jej zdarzenia. */
        destroy(clearContainer = true) {
            this.unbindEvents();
            this.unregisterSearchFunction();
            this.destroyDataTable();
            if (clearContainer) jQuery(this.containerSelector).empty();
            this.api = null;
        },

        /** Niszczy obiekt DataTable. */
        destroyDataTable() {
            if (jQuery.fn.DataTable.isDataTable(this.tableSelector)) {
                jQuery(this.tableSelector).DataTable().destroy(true);
            }
        },

        /** Przełącza tryb tylko do odczytu. */
        setReadOnly(readOnly) {
            const data = this.getData({ clean: false });
            this.cfg.readOnly = !!readOnly;
            this.init(data);
        },

        /* DANE */

        readSourceField() {
            if (!this.cfg.sourceField) return [];
            const raw = jr_get_value(this.cfg.sourceField);
            if (window.tools.isEmpty(raw)) return [];
            try {
                const parsed = JSON.parse(raw);
                return Array.isArray(parsed) ? parsed : [];
            } catch (e) {
                console.error(`eDataTables[${this.name}]: błąd parsowania JSON z pola ${this.cfg.sourceField}`, e);
                window.tools.notify('error', 'Nie udało się wczytać danych tabeli (nieprawidłowy JSON).', 10);
                return [];
            }
        },

        /** Przygotowuje wiersze do wczytania. */
        prepareRows(rows) {
            const source = Array.isArray(rows) ? rows : [];
            const key = this.cfg.rowId;
            let nextId = this.nextRowId(source);

            return source.map((input) => {
                const row = Object.assign({}, input);
                if (window.tools.isEmpty(row[key])) row[key] = nextId++;

                if (this.cfg.normalizeOnLoad) this.normalizeRow(row);
                this.applyComputed(row);
                return row;
            });
        },

        /** Normalizuje liczby i daty w wierszu. */
        normalizeRow(row, fields = null) {
            this.columns.forEach((column) => {
                const field = column.data;
                if (fields && !fields.includes(field)) return;
                if (!Object.prototype.hasOwnProperty.call(row, field)) return;
                if (column.type === 'number' && typeof row[field] === 'string') {
                    const parsed = window.tools.parseNumber(row[field]);
                    if (!Number.isNaN(parsed)) row[field] = parsed;
                }
                if (column.type === 'date' && !window.tools.isEmpty(row[field])) {
                    row[field] = window.tools.toIsoDate(row[field]) || row[field];
                }
            });
            return row;
        },

        /** Zwraca kolejny wolny identyfikator wiersza. */
        nextRowId(rows) {
            const key = this.cfg.rowId;
            const max = rows.reduce((acc, row) => {
                const num = parseInt(row[key], 10);
                return Number.isFinite(num) && num > acc ? num : acc;
            }, 0);
            return max + 1;
        },

        /** Przelicza kolumny wyliczane. */
        applyComputed(row) {
            this.columns.forEach((column) => {
                if (typeof column.compute !== 'function') return;
                try {
                    row[column.data] = column.compute(row, this);
                } catch (e) {
                    console.error(`eDataTables[${this.name}]: błąd compute dla kolumny ${column.data}`, e);
                }
            });
        },

        /** Zwraca wszystkie wiersze tabeli. */
        getData({ clean = true } = {}) {
            if (!this.api) return [];
            return this.api.rows().data().toArray().map((row) => {
                const copy = Object.assign({}, row);
                if (clean) Object.keys(copy).forEach((key) => { if (key.charAt(0) === '_') delete copy[key]; });
                return copy;
            });
        },

        /** Zwraca wiersze widoczne po filtrach. */
        getVisibleRows() {
            if (!this.api) return [];
            return this.api.rows({ search: 'applied', order: 'applied' }).data().toArray();
        },

        /** Zwraca wiersz o podanym identyfikatorze. */
        getRow(rowId) {
            const rowApi = this.findRowApi(rowId);
            return rowApi ? rowApi.data() : null;
        },

        /** Zwraca API wiersza o podanym identyfikatorze. */
        findRowApi(rowId) {
            if (!this.api) return null;
            const key = this.cfg.rowId;
            const rowApi = this.api.row((index, data) => String(data[key]) === String(rowId));
            return rowApi.any() ? rowApi : null;
        },

        /** Podmienia dane tabeli. */
        setData(rows) {
            if (!this.api) return this.init(rows);
            const prepared = this.prepareRows(rows);
            this.selectedIds.clear();
            this.api.clear().rows.add(prepared).draw(false);
            this.afterDataChange();
            return this;
        },

        /** Wczytuje dane z pola sourceField. */
        loadFromField() {
            return this.setData(this.readSourceField());
        },

        /** Zapisuje dane do pola sourceField. */
        save() {
            if (!this.cfg.sourceField || !this.api) return true;
            jr_set_value(this.cfg.sourceField, JSON.stringify(this.getData()));
            return true;
        },

        /** Zapisuje dane i odświeża zaznaczenie po zmianie. */
        afterDataChange() {
            if (this.cfg.autoSync) this.save();
            this.updateSelectionUi();
        },

        /* OPERACJE NA WIERSZACH */

        /** Tworzy nowy wiersz z wartościami domyślnymi. */
        buildNewRow(values = {}) {
            const key = this.cfg.rowId;
            const row = {};

            this.columns.forEach((column) => {
                if (column.default !== undefined) row[column.data] = window.tools.callIfFunction(column.default, this);
                else if (column.type === 'checkbox') row[column.data] = column.uncheckedValue;
                else if (column.type === 'number') row[column.data] = null;
                else row[column.data] = '';
            });
            Object.assign(row, window.tools.callIfFunction(this.cfg.newRow, this) || {}, values);
            if (window.tools.isEmpty(row[key])) row[key] = this.nextRowId(this.api ? this.api.rows().data().toArray() : []);
            this.normalizeRow(row);
            this.applyComputed(row);
            return row;
        },

        /** Dodaje wiersz. */
        addRow(values = {}, { focus = true } = {}) {
            if (!this.api) return null;
            const row = this.buildNewRow(values);
            const rowApi = this.api.row.add(row);
            this.api.draw(false);
            this.showRow(rowApi, focus);

            if (typeof this.cfg.onAdd === 'function') this.cfg.onAdd(row, this);
            this.afterDataChange();
            return row;
        },

        /** Pokazuje wiersz i ustawia w nim kursor. */
        showRow(rowApi, focus) {
            const rowIndex = rowApi.index();
            const position = this.api.rows({ search: 'applied', order: 'applied' }).indexes().toArray().indexOf(rowIndex);

            if (position === -1) {
                window.tools.notify('info', 'Dodany wiersz jest ukryty przez aktywne filtry.', 5);
                return;
            }
            const pageLength = this.api.page.len();
            if (this.cfg.paging && pageLength > 0) {
                const page = Math.floor(position / pageLength);
                if (page !== this.api.page()) this.api.page(page).draw(false);
            }
            if (focus && this.editor && typeof this.editor.focusRow === 'function') this.editor.focusRow(this, rowApi);
        },

        /** Aktualizuje wiersz. */
        updateRow(rowId, values, { redraw = true } = {}) {
            const rowApi = this.findRowApi(rowId);
            if (!rowApi) return null;
            const row = rowApi.data();
            Object.assign(row, values);
            this.normalizeRow(row, Object.keys(values || {}));
            this.applyComputed(row);
            rowApi.invalidate();
            if (rowApi.node()) this.applyRowState(rowApi.node(), row);
            if (redraw) this.api.draw(false);
            this.afterDataChange();
            return row;
        },

        /** Usuwa wiersze. */
        removeRows(rowIds) {
            if (!this.api) return 0;
            const ids = new Set((rowIds || []).map(String));
            const key = this.cfg.rowId;
            const rowsApi = this.api.rows((index, data) => ids.has(String(data[key])));
            const rows = rowsApi.data().toArray();
            if (!rows.length) return 0;

            if (typeof this.cfg.beforeRemove === 'function' && this.cfg.beforeRemove(rows, this) === false) return 0;

            rowsApi.remove();
            rows.forEach((row) => this.selectedIds.delete(String(row[key])));
            this.api.draw(false);

            if (typeof this.cfg.onRemove === 'function') this.cfg.onRemove(rows, this);
            this.afterDataChange();
            return rows.length;
        },

        /** Usuwa zaznaczone wiersze. */
        removeSelected() {
            const ids = Array.from(this.selectedIds);
            if (!ids.length) {
                window.tools.notify('warn', 'Zaznacz co najmniej jeden wiersz do usunięcia.', 5);
                return;
            }
            const run = () => {
                const removed = this.removeRows(ids);
                if (removed) window.tools.notify('success', `Usunięto ${window.tools.pluralRows(removed)}.`, 3);
            };
            if (this.cfg.confirmRemove) {
                window.tools.confirm(`edt_confirm_${this.tableId}`, 'Potwierdź usunięcie',
                    `Czy na pewno usunąć ${window.tools.pluralRows(ids.length)}?`, run);
            } else {
                run();
            }
        },

        /** Zwraca identyfikatory zaznaczonych wierszy. */
        getSelectedIds() {
            return Array.from(this.selectedIds);
        },

        /** Zwraca zaznaczone wiersze. */
        getSelectedRows() {
            if (!this.api) return [];
            const key = this.cfg.rowId;
            return this.api.rows((index, data) => this.selectedIds.has(String(data[key]))).data().toArray();
        },

        /** Czyści zaznaczenie. */
        clearSelection() {
            this.selectedIds.clear();
            jQuery(this.tableSelector).find('.edt-row-check').prop('checked', false);
            this.updateSelectionUi();
        },

        /** Przerysowuje tabelę. */
        redraw(invalidate = false) {
            if (!this.api) return;
            if (invalidate) this.api.rows().invalidate();
            this.api.draw(false);
        },

        /* WALIDACJA */

        /** Waliduje dane i zwraca listę błędów. */
        validate({ notify = false } = {}) {
            if (!this.api) return [];
            const errors = [];
            const key = this.cfg.rowId;
            const orderedRows = this.api.rows({ order: 'applied', search: 'none' }).data().toArray();

            orderedRows.forEach((row, position) => {
                if (typeof this.cfg.rowEditable === 'function' && this.cfg.rowEditable(row) === false) return;

                this.columns.forEach((column) => {
                    if (!this.isColumnVisible(column)) return;
                    const value = row[column.data];
                    const label = String(column.title).replace(/<[^>]*>/g, '').trim() || column.data;
                    const prefix = `Wiersz ${position + 1}, kolumna "${label}"`;
                    const push = (message) => errors.push({ rowId: row[key], field: column.data, message: `${prefix}: ${message}` });

                    const isEmptyValue = column.type === 'checkbox' ? false : window.tools.isEmpty(value);
                    if (column.required && isEmptyValue) {
                        push('pole jest wymagane.');
                        return;
                    }
                    if (column.type === 'number' && !window.tools.isEmpty(value)) {
                        const num = window.tools.parseNumber(value);
                        if (Number.isNaN(num)) push('nieprawidłowa liczba.');
                        else if (column.min !== null && num < column.min) push(`wartość mniejsza niż ${window.tools.formatNumber(column.min, column.decimals)}.`);
                        else if (column.max !== null && num > column.max) push(`wartość większa niż ${window.tools.formatNumber(column.max, column.decimals)}.`);
                    }
                    if (column.type === 'text' && column.maxLength && String(value ?? '').length > column.maxLength) {
                        push(`przekroczono ${column.maxLength} znaków.`);
                    }
                });
            });

            if (notify) {
                this.highlightErrors(errors);
                errors.slice(0, 5).forEach((error) => window.tools.notify('error', error.message, 10));
                if (errors.length > 5) window.tools.notify('error', `Pozostałe błędy w tabeli: ${errors.length - 5}.`, 10);
            }
            return errors;
        },

        /** Podświetla komórki z błędami. */
        highlightErrors(errors) {
            const $table = jQuery(this.tableSelector);
            $table.find('td.edt-cell-invalid').removeClass('edt-cell-invalid');
            if (!errors.length || !this.api) return;

            const byRow = new Map();
            errors.forEach((error) => {
                const id = String(error.rowId);
                if (!byRow.has(id)) byRow.set(id, new Set());
                byRow.get(id).add(error.field);
            });

            byRow.forEach((fields, rowId) => {
                const rowApi = this.findRowApi(rowId);
                if (!rowApi) return;
                this.dtColumnMap.forEach((column, dtIndex) => {
                    if (column && typeof column === 'object' && fields.has(column.data)) {
                        const node = this.api.cell(rowApi.index(), dtIndex).node();
                        if (node) jQuery(node).addClass('edt-cell-invalid');
                    }
                });
            });
        },

        /* BUDOWA TABELI */

        isColumnVisible(column) {
            return !!window.tools.callIfFunction(column.visible, this);
        },

        /** Sprawdza, czy komórka jest edytowalna. */
        isCellEditable(column, row) {
            if (this.readOnly || column.type === 'html' || typeof column.compute === 'function') return false;
            if (typeof this.cfg.rowEditable === 'function' && this.cfg.rowEditable(row) === false) return false;
            return !!window.tools.callIfFunction(column.editable, row, this);
        },

        /** Tworzy element table z nagłówkami grupowymi. */
        buildTableElement() {
            const $table = jQuery('<table/>', { id: this.tableId, class: this.cfg.tableClass });
            const groups = this.cfg.groupHeaders;
            if (!Array.isArray(groups) || !groups.length) return $table;

            const spanSum = groups.reduce((acc, group) => acc + (parseInt(group.span, 10) || 1), 0);
            if (spanSum !== this.columns.length) {
                console.warn(`eDataTables[${this.name}]: suma "span" w groupHeaders (${spanSum}) różni się od liczby kolumn (${this.columns.length}). Nagłówki grupowe pominięte.`);
                return $table;
            }

            const $thead = jQuery('<thead/>');
            const $groupRow = jQuery('<tr class="edt-group-header"/>');
            const $columnRow = jQuery('<tr/>');

            if (this.features.select) $groupRow.append('<th></th>');
            groups.forEach((group) => {
                $groupRow.append(jQuery('<th/>', {
                    colspan: parseInt(group.span, 10) || 1,
                    class: `edt-group-cell ${group.className || ''}`,
                    html: group.title || ''
                }));
            });
            if (this.features.actions) $groupRow.append('<th></th>');

            const totalColumns = this.columns.length + (this.features.select ? 1 : 0) + (this.features.actions ? 1 : 0);
            for (let i = 0; i < totalColumns; i++) $columnRow.append('<th></th>');

            return $table.append($thead.append($groupRow, $columnRow));
        },

        /** Buduje opcje DataTable. */
        buildDataTableOptions(rows) {
            const dtColumns = [];
            this.dtColumnMap = [];
            let minWidth = 0;

            if (this.features.select) {
                this.dtColumnMap.push('select');
                dtColumns.push({
                    data:           null,
                    title:          '<input type="checkbox" class="edt-master-check" title="Zaznacz wszystkie widoczne">',
                    className:      'edt-col-select',
                    width:          '32px',
                    orderable:      false,
                    searchable:     false,
                    defaultContent: '',
                    render:         (value, type, row) => this.renderSelectCell(type, row)
                });
                minWidth += 32;
            }

            this.columns.forEach((column) => {
                this.dtColumnMap.push(column);
                const visible = this.isColumnVisible(column);
                const width = window.tools.cssSize(column.width);
                if (visible) minWidth += parseInt(width, 10) || 100;

                dtColumns.push({
                    data:           column.data,
                    title:          column.title || column.data,
                    className:      `edt-type-${column.type} ${column.className || ''}`.trim(),
                    width:          width,
                    visible:        visible,
                    orderable:      column.orderable !== false && column.type !== 'html',
                    defaultContent: '',
                    render:         (value, type, row) => this.renderCell(column, value, type, row)
                });
            });

            if (this.features.actions) {
                this.dtColumnMap.push('actions');
                const width = window.tools.cssSize(this.cfg.actionsWidth);
                minWidth += parseInt(width, 10) || 100;
                dtColumns.push({
                    data:           null,
                    title:          this.cfg.actionsTitle,
                    className:      'edt-col-actions',
                    width:          width,
                    orderable:      false,
                    searchable:     false,
                    defaultContent: '',
                    render:         (value, type, row) => this.renderActionsCell(type, row)
                });
            }

            this.minWidth = minWidth;

            const options = {
                language:       Object.assign({}, window.eDataTables.LANG_PL, this.cfg.language || {}),
                data:           rows,
                columns:        dtColumns,
                autoWidth:      false,
                deferRender:    true,
                paging:         !!this.cfg.paging,
                pageLength:     this.cfg.pageLength,
                lengthMenu:     this.cfg.lengthMenu,
                ordering:       !!this.cfg.ordering,
                order:          this.resolveOrder(),
                info:           !!this.cfg.info,
                searching:      true,   // wymagane przez filtry kolumnowe; globalne pole "Szukaj" nie jest wyświetlane
                dom:            "<'edt-toolbar'<'edt-toolbar-actions'>l>r<'edt-scroll't><'edt-footer'ip>",
                createdRow:     (tr, row) => this.onCreatedRow(tr, row),
                // API z settings, bo DataTable() jeszcze go nie zwróciło
                drawCallback:   (settings) => this.onDrawTable(settings),
                initComplete:   (settings) => this.onInitComplete(settings)
            };
            return Object.assign(options, this.cfg.dataTableOptions || {});
        },

        /** Zamienia nazwy pól w order na indeksy kolumn. */
        resolveOrder() {
            if (!Array.isArray(this.cfg.order)) return [];
            return this.cfg.order.map(([field, direction]) => {
                const index = this.dtColumnMap.findIndex((column) => column && column.data === field);
                return index === -1 ? null : [index, direction || 'asc'];
            }).filter(Boolean);
        },

        /** Ustawia atrybuty nowego wiersza. */
        onCreatedRow(tr, row) {
            tr.setAttribute('data-row-id', row[this.cfg.rowId]);
            this.applyRowState(tr, row);
        },

        /** Ustawia klasy CSS wiersza. */
        applyRowState(tr, row) {
            const $tr = jQuery(tr);
            const locked = typeof this.cfg.rowEditable === 'function' && this.cfg.rowEditable(row) === false;
            $tr.toggleClass('edt-row-locked', locked);

            if (typeof this.cfg.rowClass === 'function') {
                if (tr._edtRowClass) $tr.removeClass(tr._edtRowClass);
                tr._edtRowClass = this.cfg.rowClass(row, this) || '';
                if (tr._edtRowClass) $tr.addClass(tr._edtRowClass);
            }
        },

        /** Kończy inicjalizację tabeli. */
        onInitComplete(settings) {
            this.api = new jQuery.fn.dataTable.Api(settings);
            const $wrapper = jQuery(this.api.table().container());
            $wrapper.addClass('edt-wrapper');
            jQuery(this.tableSelector).css('min-width', `${this.minWidth}px`);
            if (this.readOnly) $wrapper.addClass('edt-readonly');

            this.renderToolbar();
            if (this.features.filters) this.buildFilters();
            this.updateSelectionUi();

            if (typeof this.cfg.onInit === 'function') this.cfg.onInit(this);
        },

        /** Odświeża checkboxy po przerysowaniu. */
        onDrawTable(settings) {
            if (!this.api) {
                if (!this.features) return;
                this.api = new jQuery.fn.dataTable.Api(settings);
            }
            const $table = jQuery(this.tableSelector);
            $table.find('.edt-row-check').each((index, element) => {
                element.checked = this.selectedIds.has(String(element.getAttribute('data-id')));
            });
            this.updateSelectionUi();
            if (typeof this.cfg.onDraw === 'function') this.cfg.onDraw(this);
        },

        /* RENDEROWANIE KOMÓREK */

        renderSelectCell(type, row) {
            if (type !== 'display') return '';
            const id = window.tools.escapeHtml(row[this.cfg.rowId]);
            const checked = this.selectedIds.has(String(row[this.cfg.rowId])) ? 'checked' : '';
            return `<input type="checkbox" class="edt-row-check" data-id="${id}" ${checked}>`;
        },

        /** Renderuje przyciski akcji wiersza. */
        renderActionsCell(type, row) {
            if (type !== 'display') return '';
            return this.actions.map((action, index) => {
                if (typeof action.visible === 'function' && !action.visible(row, this)) return '';
                if (action.visible === false) return '';
                const icon = action.icon ? `<i class="${window.tools.escapeHtml(action.icon)}"></i> ` : '';
                const title = window.tools.escapeHtml(action.title || action.label || '');
                const disabled = (typeof action.disabled === 'function' && action.disabled(row, this)) ? 'disabled' : '';
                return `<button type="button" class="jr-btn edt-action ${window.tools.escapeHtml(action.className || '')}" `
                    + `data-action="${index}" title="${title}" ${disabled}>${icon}${window.tools.escapeHtml(action.label || '')}</button>`;
            }).join('');
        },

        /** Renderuje komórkę według typu (display, sort, filter). */
        renderCell(column, value, type, row) {
            if (type === 'sort' || type === 'type') return this.sortValue(column, value);
            if (type === 'filter') return this.textValue(column, value);
            if (typeof column.render === 'function') return column.render(value, row, this);

            if (this.editor && typeof this.editor.renderEditor === 'function' && this.isCellEditable(column, row)) {
                return this.editor.renderEditor(this, column, value, row);
            }
            return this.renderReadOnly(column, value, row);
        },

        /** Renderuje komórkę bez edycji. */
        renderReadOnly(column, value, row) {
            const tools = window.tools;
            switch (column.type) {
                case 'number':
                    return tools.escapeHtml(tools.formatNumber(value, column.decimals));
                case 'date':
                    return tools.escapeHtml(tools.toIsoDate(value));
                case 'select': {
                    const options = tools.normalizeOptions(tools.callIfFunction(column.options, row, this));
                    const current = tools.isEmpty(value) ? '' : String(value);
                    const found = options.find((option) => option.value === current);
                    return tools.escapeHtml(found ? found.label : current);
                }
                case 'checkbox': {
                    const checked = String(value) === String(column.checkedValue) ? 'checked' : '';
                    return `<input type="checkbox" class="edt-input-check" ${checked} disabled>`;
                }
                case 'html':
                    return value === null || value === undefined ? '' : String(value);
                default:
                    return tools.escapeHtml(value);
            }
        },

        /** Zwraca wartość do sortowania. */
        sortValue(column, value) {
            switch (column.type) {
                case 'number': {
                    const num = window.tools.parseNumber(value);
                    return num === null || Number.isNaN(num) ? '' : num;
                }
                case 'date':
                    return window.tools.toIsoDate(value);
                default:
                    return this.textValue(column, value);
            }
        },

        /** Zwraca wartość tekstową do filtrowania. */
        textValue(column, value) {
            if (value === null || value === undefined) return '';
            switch (column.type) {
                case 'number':
                    return window.tools.formatNumber(value, column.decimals);
                case 'date':
                    return window.tools.toIsoDate(value);
                case 'select': {
                    const options = window.tools.normalizeOptions(window.tools.callIfFunction(column.options, {}, this));
                    const found = options.find((option) => option.value === String(value));
                    return found ? found.label : String(value);
                }
                case 'html':
                    return String(value).replace(/<[^>]*>/g, ' ');
                default:
                    return String(value);
            }
        },

        /* ZDARZENIA */

        bindEvents() {
            const ns = this.ns;
            const $container = jQuery(this.containerSelector);
            $container.off(ns);

            // Zdarzenia trybu edycji (eDataTablesInline / eDataTablesPopup)
            if (this.editor && typeof this.editor.bindEvents === 'function') this.editor.bindEvents(this, $container, ns);

            // Zaznaczanie wierszy
            $container.on(`change${ns}`, '.edt-row-check', (event) => {
                const id = String(event.currentTarget.getAttribute('data-id'));
                if (event.currentTarget.checked) this.selectedIds.add(id);
                else this.selectedIds.delete(id);
                this.updateSelectionUi();
            });
            $container.on(`click${ns}`, '.edt-master-check', (event) => event.stopPropagation());
            $container.on(`change${ns}`, '.edt-master-check', (event) => {
                const checked = event.currentTarget.checked;
                const key = this.cfg.rowId;
                this.api.rows({ search: 'applied' }).data().toArray().forEach((row) => {
                    if (checked) this.selectedIds.add(String(row[key]));
                    else this.selectedIds.delete(String(row[key]));
                });
                jQuery(this.tableSelector).find('.edt-row-check').prop('checked', checked);
                this.updateSelectionUi();
            });

            // Przyciski akcji w wierszu
            $container.on(`click${ns}`, '.edt-action', (event) => {
                event.preventDefault();
                const action = this.actions[parseInt(event.currentTarget.getAttribute('data-action'), 10)];
                const row = this.api.row(jQuery(event.currentTarget).closest('tr')).data();
                if (action && row && typeof action.onClick === 'function') action.onClick(row, this, event);
            });

            // Podwójne kliknięcie w wiersz
            if (typeof this.cfg.onRowDblClick === 'function') {
                $container.on(`dblclick${ns}`, 'tbody tr', (event) => {
                    if (jQuery(event.target).closest('input, select, textarea, button, [contenteditable="true"]').length) return;
                    const row = this.api.row(event.currentTarget).data();
                    if (row) this.cfg.onRowDblClick(row, this, event);
                });
            }

            // Odznaczenie wierszy ukrytych przez filtr
            jQuery(this.tableSelector).on(`search.dt${ns}`, () => {
                if (!this.selectedIds.size) return;
                const key = this.cfg.rowId;
                const visible = new Set(this.api.rows({ search: 'applied' }).data().toArray().map((row) => String(row[key])));
                this.selectedIds.forEach((id) => { if (!visible.has(id)) this.selectedIds.delete(id); });
            });

            // Zamykanie popupów filtrów
            jQuery(document).off(`click${ns}`).on(`click${ns}`, (event) => {
                if (!jQuery(event.target).closest('.edt-filter').length) this.closeFilterPopups();
            });
            jQuery(window).off(`resize${ns}`).on(`resize${ns}`, () => this.closeFilterPopups());
            this.onAnyScroll = (event) => {
                if (!jQuery(event.target).closest('.edt-filter-popup').length) this.closeFilterPopups();
            };
            document.addEventListener('scroll', this.onAnyScroll, true);
        },

        /** Odpina zdarzenia tabeli. */
        unbindEvents() {
            jQuery(this.containerSelector).off(this.ns);
            jQuery(this.tableSelector).off(this.ns);
            jQuery(document).off(this.ns);
            jQuery(window).off(this.ns);
            if (this.onAnyScroll) document.removeEventListener('scroll', this.onAnyScroll, true);
            this.onAnyScroll = null;
        },

        /** Zwraca dane komórki dla elementu. */
        getCellContext(element) {
            const td = element.closest('td');
            if (!td || !this.api) return null;
            const cellApi = this.api.cell(td);
            const index = cellApi.index();
            if (!index) return null;
            const column = this.dtColumnMap[index.column];
            if (!column || typeof column !== 'object') return null;
            return { td, cellApi, column, rowApi: this.api.row(index.row), row: this.api.row(index.row).data(), rowIndex: index.row };
        },

        /** Zamienia surową wartość na wartość kolumny. Zwraca { ok, value, message }. */
        parseCellValue(column, rawValue) {
            const tools = window.tools;
            switch (column.type) {
                case 'number': {
                    const num = tools.parseNumber(rawValue);
                    if (Number.isNaN(num)) return { ok: false, message: `${column.title || column.data}: nieprawidłowa liczba "${rawValue}".` };
                    if (num !== null && column.min !== null && num < column.min) {
                        return { ok: false, message: `${column.title || column.data}: minimalna wartość to ${tools.formatNumber(column.min, column.decimals)}.` };
                    }
                    if (num !== null && column.max !== null && num > column.max) {
                        return { ok: false, message: `${column.title || column.data}: maksymalna wartość to ${tools.formatNumber(column.max, column.decimals)}.` };
                    }
                    return { ok: true, value: num === null ? null : tools.round(num, column.decimals) };
                }
                case 'checkbox': {
                    const checked = rawValue === true || rawValue === 1
                        || ['1', 'true', 'on', String(column.checkedValue)].includes(String(rawValue));
                    return { ok: true, value: checked ? column.checkedValue : column.uncheckedValue };
                }
                case 'date':
                    return { ok: true, value: tools.toIsoDate(rawValue) };
                default: {
                    let value = String(rawValue ?? '').trim();
                    if (column.maxLength) value = value.substring(0, column.maxLength);
                    return { ok: true, value };
                }
            }
        },

        /** Sprawdza, czy nowa wartość różni się od obecnej. */
        isSameValue(column, oldValue, newValue) {
            if (column.type === 'number') {
                return window.tools.parseNumber(oldValue) === newValue || (window.tools.isEmpty(oldValue) && newValue === null);
            }
            return String(oldValue ?? '') === String(newValue ?? '');
        },

        /** Zapisuje nową wartość pola i odświeża zmienione komórki. */
        applyRowChange(rowIndex, field, newValue, renderOwnCell = true) {
            const row = this.api.row(rowIndex).data();
            const oldValue = row[field];
            const column = this.columnsByField.get(field);

            const before = Object.assign({}, row);
            const editableBefore = this.dtColumnMap.map((dtColumn) => (
                dtColumn && typeof dtColumn === 'object' ? this.isCellEditable(dtColumn, before) : null
            ));
            row[field] = newValue;
            this.applyComputed(row);

            if (typeof this.cfg.onChange === 'function') {
                this.cfg.onChange({ row, field, value: newValue, oldValue, column, instance: this });
                this.applyComputed(row);
            }

            // Odświeżenie tylko zmienionych komórek (zachowuje focus)
            this.dtColumnMap.forEach((dtColumn, dtIndex) => {
                if (dtColumn === 'actions') {
                    this.api.cell(rowIndex, dtIndex).invalidate();   // widoczność przycisków może zależeć od danych
                    return;
                }
                if (!dtColumn || typeof dtColumn !== 'object') return;
                const isOwn = dtColumn.data === field;
                const changed = before[dtColumn.data] !== row[dtColumn.data]
                    || editableBefore[dtIndex] !== this.isCellEditable(dtColumn, row);
                if ((isOwn && renderOwnCell) || (!isOwn && changed)) {
                    this.api.cell(rowIndex, dtIndex).invalidate();
                }
            });
            const node = this.api.row(rowIndex).node();
            if (node) this.applyRowState(node, row);

            this.afterDataChange();
        },

        /* PASEK NARZĘDZI I ZAZNACZANIE */

        renderToolbar() {
            const $actions = jQuery(this.api.table().container()).find('.edt-toolbar-actions');
            $actions.empty();

            if (this.features.add) {
                jQuery('<button type="button" class="jr-btn edt-btn edt-btn-add" title="Dodaj wiersz"><i class="jr-icon-plus"></i> Dodaj</button>')
                    .on('click', () => (this.editor && this.editor.add ? this.editor.add(this) : this.addRow()))
                    .appendTo($actions);
            }
            if (this.features.remove) {
                jQuery('<button type="button" class="jr-btn edt-btn edt-btn-remove" title="Usuń zaznaczone wiersze" disabled><i class="jr-icon-minus"></i> Usuń zaznaczone</button>')
                    .on('click', () => this.removeSelected())
                    .appendTo($actions);
            }
            if (this.features.filters && this.cfg.resetButton) {
                jQuery('<button type="button" class="jr-btn edt-btn edt-btn-reset" title="Wyczyść filtry"><i class="jr-icon-undo"></i> Wyczyść filtry</button>')
                    .on('click', () => this.resetFilters(true))
                    .appendTo($actions);
            }
            if (this.features.select) {
                $actions.append('<span class="edt-selection-counter"></span>');
            }
        },

        /** Odświeża checkbox nagłówka i licznik zaznaczenia. */
        updateSelectionUi() {
            if (!this.api || !this.features || !this.features.select) return;
            const key = this.cfg.rowId;
            const visibleRows = this.api.rows({ search: 'applied' }).data().toArray();
            const $wrapper = jQuery(this.api.table().container());
            const $master = $wrapper.find('.edt-master-check');

            let checkedVisible = 0;
            visibleRows.forEach((row) => { if (this.selectedIds.has(String(row[key]))) checkedVisible++; });

            $master.prop('disabled', visibleRows.length === 0)
                .prop('checked', visibleRows.length > 0 && checkedVisible === visibleRows.length)
                .prop('indeterminate', checkedVisible > 0 && checkedVisible < visibleRows.length);

            const count = this.selectedIds.size;
            $wrapper.find('.edt-btn-remove').prop('disabled', count === 0);
            $wrapper.find('.edt-selection-counter')
                .text(count ? `Zaznaczono: ${count}` : '')
                .toggleClass('is-active', count > 0);
        },

        /* FILTRY KOLUMNOWE */

        /** Rejestruje filtr tabeli w ext.search. */
        registerSearchFunction() {
            this.unregisterSearchFunction();
            const tableId = this.tableId;
            const fn = (settings, searchData, dataIndex) => {
                if (settings.nTable.id !== tableId) return true;
                const row = settings.aoData[dataIndex]._aData;
                if (typeof this.cfg.rowFilter === 'function' && this.cfg.rowFilter(row, this) === false) return false;
                return this.matchesFilters(row);
            };
            fn.edtTableId = tableId;
            this.searchFn = fn;
            jQuery.fn.dataTable.ext.search.push(fn);
        },

        /** Usuwa filtr tabeli z ext.search. */
        unregisterSearchFunction() {
            const tableId = this.tableId;
            jQuery.fn.dataTable.ext.search = jQuery.fn.dataTable.ext.search.filter((fn) => fn.edtTableId !== tableId);
            this.searchFn = null;
        },

        /** Zwraca typ filtra kolumny. */
        getFilterType(column) {
            if (column.filter === false || column.type === 'html') return null;
            if (typeof column.filter === 'string') return column.filter;
            switch (column.type) {
                case 'number':   return 'number';
                case 'date':     return 'date';
                case 'select':
                case 'checkbox': return 'list';
                default:         return 'text';
            }
        },

        /** Sprawdza, czy wiersz spełnia filtry. */
        matchesFilters(row) {
            for (const field in this.filterState) {
                if (!Object.prototype.hasOwnProperty.call(this.filterState, field)) continue;
                const state = this.filterState[field];
                const column = this.columnsByField.get(field);
                if (!state || !column) continue;
                const value = row[field];

                switch (state.type) {
                    case 'text': {
                        const haystack = this.textValue(column, value).toLowerCase();
                        if (!state.terms.some((term) => haystack.includes(term))) return false;
                        break;
                    }
                    case 'number': {
                        const num = window.tools.parseNumber(value);
                        if (num === null || Number.isNaN(num)) return false;
                        if (state.min !== null && num < state.min) return false;
                        if (state.max !== null && num > state.max) return false;
                        break;
                    }
                    case 'date': {
                        const iso = window.tools.toIsoDate(value);
                        if (!iso) return false;
                        if (state.from && iso < state.from) return false;
                        if (state.to && iso > state.to) return false;
                        break;
                    }
                    case 'list': {
                        const key = window.tools.isEmpty(value) ? '' : String(value);
                        if (!state.values.has(key)) return false;
                        break;
                    }
                    default:
                        break;
                }
            }
            return true;
        },

        /** Zwraca opcje filtra listy. */
        getListOptions(column) {
            let options;
            if (column.type === 'checkbox') {
                options = [
                    { value: String(column.checkedValue), label: String(column.checkedValue) },
                    { value: String(column.uncheckedValue), label: String(column.uncheckedValue) }
                ];
            } else if (column.options) {
                options = window.tools.normalizeOptions(window.tools.callIfFunction(column.options, {}, this));
            } else {
                const distinct = new Set(this.api.rows().data().toArray().map((row) => (window.tools.isEmpty(row[column.data]) ? '' : String(row[column.data]))));
                options = Array.from(distinct).sort().map((value) => ({ value, label: value }));
            }
            const hasEmpty = this.api.rows().data().toArray().some((row) => window.tools.isEmpty(row[column.data]));
            if (hasEmpty && !options.some((option) => option.value === '')) options.push({ value: '', label: '(puste)' });
            return options.map((option) => (option.value === '' ? { value: '', label: '(puste)' } : option));
        },

        /** Dodaje filtry do nagłówków kolumn. */
        buildFilters() {
            this.dtColumnMap.forEach((column, dtIndex) => {
                if (!column || typeof column !== 'object') return;
                const filterType = this.getFilterType(column);
                if (!filterType || !this.api.column(dtIndex).visible()) return;

                const $th = jQuery(this.api.column(dtIndex).header());
                $th.find('.edt-filter').remove();
                $th.addClass('edt-has-filter');

                const $filter = jQuery(`
                    <span class="edt-filter" data-field="${window.tools.escapeHtml(column.data)}">
                        <span class="edt-filter-trigger" title="Filtruj">&#9660;</span>
                        <div class="edt-filter-popup edt-filter-${filterType}">
                            <div class="edt-filter-header">
                                <span class="edt-filter-title"></span>
                                <span class="edt-filter-clear" title="Wyczyść filtr tej kolumny">&#10005;</span>
                            </div>
                            <div class="edt-filter-body"></div>
                            <div class="edt-filter-footer">
                                <button type="button" class="jr-btn edt-filter-cancel">Anuluj</button>
                                <button type="button" class="jr-btn edt-filter-ok">OK</button>
                            </div>
                        </div>
                    </span>`);
                $filter.find('.edt-filter-title').text(String(column.title).replace(/<[^>]*>/g, '').trim() || column.data);
                $th.append($filter);

                // Zdarzenia na elemencie filtra, aby nie sortować kolumny
                $filter.on('click', '.edt-filter-trigger', (event) => {
                    event.stopPropagation();
                    this.toggleFilterPopup($filter, column, filterType);
                });
                $filter.on('click', '.edt-filter-ok', () => { this.applyFilter($filter, column, filterType); this.closeFilterPopups(); });
                $filter.on('click', '.edt-filter-cancel', () => this.closeFilterPopups());
                $filter.on('click', '.edt-filter-clear', () => { this.clearFilter(column.data); this.closeFilterPopups(); });
                $filter.on('keydown', 'input', (event) => {
                    if (event.key === 'Enter') {
                        event.preventDefault();
                        this.applyFilter($filter, column, filterType);
                        this.closeFilterPopups();
                    } else if (event.key === 'Escape') {
                        this.closeFilterPopups();
                    }
                });
                $filter.on('click keydown keypress keyup mousedown', (event) => event.stopPropagation());
            });
            this.refreshFilterIndicators();
        },

        /** Otwiera lub zamyka okno filtra. */
        toggleFilterPopup($filter, column, filterType) {
            const $popup = $filter.find('.edt-filter-popup');
            const wasOpen = $popup.is(':visible');
            jQuery('.edt-filter-popup').hide();   // także popupy innych tabel na formularzu
            if (wasOpen) return;

            $filter.find('.edt-filter-body').html(this.getFilterBodyHtml(column, filterType));
            const rect = $filter.find('.edt-filter-trigger').get(0).getBoundingClientRect();
            $popup.css({ top: `${rect.bottom + 4}px`, left: `${Math.max(8, rect.right - 240)}px` }).show();
            $popup.find('input[type="text"], input[type="date"]').first().trigger('focus');
        },

        /** Zamyka okna filtrów. */
        closeFilterPopups() {
            jQuery(this.containerSelector).find('.edt-filter-popup').hide();
        },

        /** Zwraca HTML okna filtra. */
        getFilterBodyHtml(column, filterType) {
            const state = this.filterState[column.data];
            const esc = (value) => window.tools.escapeHtml(value);

            switch (filterType) {
                case 'number': {
                    const min = state ? window.tools.formatNumber(state.min, null) : '';
                    const max = state ? window.tools.formatNumber(state.max, null) : '';
                    return `<label>Od <input type="text" class="edt-f-min" value="${esc(min)}"></label>
                            <label>Do <input type="text" class="edt-f-max" value="${esc(max)}"></label>`;
                }
                case 'date':
                    return `<label>Od <input type="date" class="edt-f-from" value="${esc(state ? state.from : '')}"></label>
                            <label>Do <input type="date" class="edt-f-to" value="${esc(state ? state.to : '')}"></label>`;
                case 'list': {
                    const options = this.getListOptions(column);
                    const items = options.map((option) => {
                        const checked = !state || state.values.has(option.value) ? 'checked' : '';
                        return `<label class="edt-f-option"><input type="checkbox" value="${esc(option.value)}" ${checked}> ${esc(option.label)}</label>`;
                    }).join('');
                    return `<label class="edt-f-option edt-f-all"><input type="checkbox" class="edt-f-toggle-all" ${state ? '' : 'checked'}> <b>Zaznacz wszystkie</b></label>
                            <div class="edt-f-options">${items}</div>`;
                }
                default:
                    return `<input type="text" class="edt-f-text" placeholder="Fraza lub kilka fraz po przecinku" value="${esc(state ? state.raw : '')}">`;
            }
        },

        /** Zapisuje i stosuje filtr kolumny. */
        applyFilter($filter, column, filterType) {
            const $body = $filter.find('.edt-filter-body');
            const field = column.data;
            let state = null;

            switch (filterType) {
                case 'number': {
                    const min = window.tools.parseNumber($body.find('.edt-f-min').val());
                    const max = window.tools.parseNumber($body.find('.edt-f-max').val());
                    if (Number.isNaN(min) || Number.isNaN(max)) {
                        window.tools.notify('warn', 'Podaj prawidłowe liczby w filtrze.', 5);
                        return;
                    }
                    if (min !== null || max !== null) state = { type: 'number', min, max };
                    break;
                }
                case 'date': {
                    const from = $body.find('.edt-f-from').val() || '';
                    const to = $body.find('.edt-f-to').val() || '';
                    if (from || to) state = { type: 'date', from, to };
                    break;
                }
                case 'list': {
                    const $options = $body.find('.edt-f-options input[type="checkbox"]');
                    const values = new Set($options.filter(':checked').map((i, el) => el.value).get());
                    if (values.size !== $options.length) state = { type: 'list', values };
                    break;
                }
                default: {
                    const raw = String($body.find('.edt-f-text').val() || '').trim();
                    const terms = raw.split(',').map((term) => term.trim().toLowerCase()).filter(Boolean);
                    if (terms.length) state = { type: 'text', raw, terms };
                }
            }

            if (state) this.filterState[field] = state;
            else delete this.filterState[field];

            this.refreshFilterIndicators();
            this.api.draw();
        },

        /** Czyści filtr kolumny. */
        clearFilter(field) {
            delete this.filterState[field];
            this.refreshFilterIndicators();
            this.api.draw();
        },

        /** Czyści filtry kolumn. */
        resetFilters(notify = false) {
            if (!this.api) return;
            this.filterState = {};
            this.api.search('').columns().search('');
            this.refreshFilterIndicators();
            this.api.draw();
            if (notify) window.tools.notify('success', 'Filtry zostały wyczyszczone.', 2);
        },

        /** Sprawdza, czy są aktywne filtry. */
        hasActiveFilters() {
            return Object.keys(this.filterState).length > 0;
        },

        /** Odświeża oznaczenia aktywnych filtrów. */
        refreshFilterIndicators() {
            const $wrapper = jQuery(this.api.table().container());
            $wrapper.find('.edt-filter').each((index, element) => {
                const field = element.getAttribute('data-field');
                jQuery(element).find('.edt-filter-trigger').toggleClass('edt-filter-active', !!this.filterState[field]);
            });
            $wrapper.find('.edt-btn-reset').prop('disabled', !this.hasActiveFilters());
        },
    },
};

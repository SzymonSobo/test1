/**
 * Konfiguracja tabeli pozycji z edycją w komórkach.
 * Wymaga elementów: Description "ItemsTable", Hidden "ItemsJson" (pole TEXT).
 */
window.itemsTable = window.itemsTable || {

    /** Nazwa instancji tabeli. */
    NAME: 'items',

    /** Element Description z tabelą. */
    CONTAINER: 'ItemsTable',

    /** Pole Hidden z danymi JSON. */
    SOURCE_FIELD: 'ItemsJson',

    /** Kroki tylko do odczytu. */
    READONLY_STEPS: Object.freeze(['30', '40']),

    /** Tryb podglądu. */
    MODE_READONLY: '2',

    /** Lista jednostek miary. */
    UNITS: Object.freeze(['szt', 'kg', 'm', 'opak']),

    /** Tworzy tabelę. */
    init() {
        this.table = window.eDataTables.create(this.getConfig());
        return this.table;
    },

    /** Sprawdza, czy tabela jest tylko do odczytu. */
    isReadOnly() {
        const step = String(window.$JRSTEP?.step || '');
        return this.READONLY_STEPS.includes(step) || jr_get_value('jr_mode') === this.MODE_READONLY;
    },

    /** Zwraca konfigurację tabeli. */
    getConfig() {
        const tools = window.tools;

        return {
            name:        this.NAME,
            container:   this.CONTAINER,
            sourceField: this.SOURCE_FIELD,
            rowId:       'row_id',
            editMode:    'inline',
            readOnly:    () => this.isReadOnly(),
            order:       [['Index', 'asc']],
            pageLength:  50,

            columns: [
                { data: 'Index',        title: 'Indeks',       type: 'text',     width: 90,  maxLength: 100, required: true },
                { data: 'Name',         title: 'Nazwa',        type: 'text',     width: 220, maxLength: 500, required: true },
                { data: 'Unit',         title: 'JM',           type: 'select',   width: 70,  options: this.UNITS },
                { data: 'Quantity',     title: 'Ilość',        type: 'number',   width: 80,  decimals: 0, min: 0, required: true },
                { data: 'Price',        title: 'Cena netto',   type: 'number',   width: 100, decimals: 2, min: 0 },
                {
                    data: 'Value', title: 'Wartość', type: 'number', width: 110, decimals: 2,
                    compute: (row) => tools.round((tools.parseNumber(row.Quantity) || 0) * (tools.parseNumber(row.Price) || 0), 2)
                },
                { data: 'Active',       title: 'Aktywny',      type: 'checkbox', width: 70 },
                { data: 'DeliveryDate', title: 'Data dostawy', type: 'date',     width: 130 },
                { data: 'Notes',        title: 'Uwagi',        type: 'text',     width: 200, maxLength: 500, filter: false }
            ],

            groupHeaders: [
                { title: 'Pozycja', span: 3 },
                { title: 'Wartości', span: 3 },
                { title: '', span: 3 }
            ],

            actions: [
                {
                    name: 'duplicate', label: 'Kopiuj', title: 'Duplikuj wiersz',
                    visible: () => !this.isReadOnly(),
                    onClick: (row, table) => {
                        const copy = Object.assign({}, row);
                        delete copy.row_id;
                        table.addRow(copy);
                    }
                }
            ],

            rowClass: (row) => (row.Active === 'NIE' ? 'edt-row-muted' : ''),

            onChange: ({ row, field, value }) => {
                if (field === 'Index' && value) row.Index = String(value).toUpperCase();
            }
        };
    }
};

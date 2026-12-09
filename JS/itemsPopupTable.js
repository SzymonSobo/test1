/**
 * Konfiguracja tabeli pozycji z edycją w popupie (jak w Zarządzaniu Cenami).
 * Description "ItemsPopupTable", Hidden "ItemsPopupJson" (pole TEXT),
 * sekcja "sItemEdit" (ukryta) z polami EditIndex, EditName, EditUnit (lista),
 * EditQuantity, EditPrice (liczbowe), EditActive (checkbox), EditDeliveryDate (data), EditNotes.
 */
window.itemsPopupTable = window.itemsPopupTable || {

    /** Nazwa instancji tabeli. */
    NAME: 'itemsPopup',

    /** Element Description z tabelą. */
    CONTAINER: 'ItemsPopupTable',

    /** Pole Hidden z danymi JSON. */
    SOURCE_FIELD: 'ItemsPopupJson',

    /** Sekcja formularza z polami edycji. */
    EDIT_SECTION: 'sItemEdit',

    /** Kroki tylko do odczytu. */
    READONLY_STEPS: Object.freeze(['30', '40']),

    /** Tryb podglądu. */
    MODE_READONLY: '2',

    /** Tworzy tabelę. */
    init() {
        jQuery(`#${this.EDIT_SECTION}`).hide();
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
            editMode:    'popup',
            readOnly:    () => this.isReadOnly(),
            order:       [['Index', 'asc']],

            popup: {
                section:   this.EDIT_SECTION,
                titleAdd:  'Nowa pozycja',
                titleEdit: 'Edycja pozycji',
                options:   { resizable: false },
                fields: {
                    Index:        'EditIndex',
                    Name:         'EditName',
                    Unit:         'EditUnit',
                    Quantity:     'EditQuantity',
                    Price:        'EditPrice',
                    Active:       'EditActive',
                    DeliveryDate: 'EditDeliveryDate',
                    Notes:        'EditNotes'
                },
                beforeSave: (values) => {
                    values.Index = String(values.Index || '').toUpperCase();
                    return true;
                }
            },

            columns: [
                { data: 'Index',        title: 'Indeks',       type: 'text',     width: 90,  required: true },
                { data: 'Name',         title: 'Nazwa',        type: 'text',     width: 220, required: true },
                { data: 'Unit',         title: 'JM',           type: 'select',   width: 70,  options: ['szt', 'kg', 'm', 'opak'] },
                { data: 'Quantity',     title: 'Ilość',        type: 'number',   width: 80,  decimals: 0, min: 0, required: true },
                { data: 'Price',        title: 'Cena netto',   type: 'number',   width: 100, decimals: 2, min: 0 },
                {
                    data: 'Value', title: 'Wartość', type: 'number', width: 110, decimals: 2,
                    compute: (row) => tools.round((tools.parseNumber(row.Quantity) || 0) * (tools.parseNumber(row.Price) || 0), 2)
                },
                { data: 'Active',       title: 'Aktywny',      type: 'checkbox', width: 70 },
                { data: 'DeliveryDate', title: 'Data dostawy', type: 'date',     width: 130 },
                { data: 'Notes',        title: 'Uwagi',        type: 'text',     width: 200, filter: false }
            ],

            rowClass: (row) => (row.Active === 'NIE' ? 'edt-row-muted' : '')
        };
    }
};

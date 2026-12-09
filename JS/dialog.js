/**
 * Kontroler formularza. Skrypt globalny dialogu "dialog".
 * Zdarzenie onLoad dialogu: window.dialog.afterPrepare();
 * Jeśli proces ma już dialog.afterPrepare, dopisz w nim tylko inicjalizację tabeli.
 */
window.dialog = window.dialog || {

    /** Uruchamiane po wyrenderowaniu formularza. */
    afterPrepare() {
        window.itemsTable.init();          // edycja w komórkach (editMode: 'inline')
        // window.itemsPopupTable.init();  // edycja w popupie (editMode: 'popup')
    }
};

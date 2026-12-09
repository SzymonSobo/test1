/**
 * Skrypt globalny dialogu "beforeSave".
 * Zdarzenie onSave dialogu: if(!beforeSave()) { return false; }
 */

/** Zapisuje tabele przed zapisem formularza. */
function beforeSave() {
    return window.eDataTables.saveAll();
}

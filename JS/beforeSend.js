/**
 * Skrypt globalny dialogu "beforeSend".
 * Zdarzenie onSubmit dialogu: if(!beforeSend()) { return false; }
 */

/** Zapisuje i waliduje tabele przed wysłaniem kroku. */
function beforeSend() {
    window.eDataTables.saveAll();
    return window.eDataTables.validateAll({ notify: true });
}

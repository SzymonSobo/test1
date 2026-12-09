# eDataTables

Edytowalna tabela DataTables konfigurowana jednym obiektem. Edycja w komórkach (`inline`) albo w oknie popup z sekcji formularza (`popup`).

## Uruchomienie

1. **Pole na dane:** dodaj w tabeli procesu pole TEXT, np. `ItemsJson`.

2. **Formularz:**
   - element Description na tabelę, np. `ItemsTable`,
   - element Hidden podpięty pod pole z punktu 1,
   - tylko tryb popup: sekcja z polami edycji, np. `sItemEdit` (ukrywana automatycznie).

3. **Skrypty dialogu** (globalne, nazwa = nazwa pliku bez rozszerzenia), w tej kolejności:

   | Skrypt | Typ | Uwagi |
   | --- | --- | --- |
   | `tools` | JavaScript | bez zmian |
   | `eDataTables` | JavaScript | bez zmian |
   | `eDataTablesInline` i/lub `eDataTablesPopup` | JavaScript | bez zmian, tylko tryb, którego używasz |
   | `itemsTable` lub `itemsPopupTable` | JavaScript | konfiguracja tabeli, punkt 4 |
   | `dialog`, `beforeSave`, `beforeSend` | JavaScript | bez zmian lub dopisz do istniejących |
   | `style` | Inny | bez zmian |

4. **Konfiguracja:** w `itemsTable` / `itemsPopupTable` ustaw:
   - `CONTAINER`: nazwa elementu Description,
   - `SOURCE_FIELD`: nazwa pola Hidden,
   - `READONLY_STEPS`: kroki tylko do odczytu,
   - `columns`: kolumny tabeli,
   - tryb popup: `popup.section` i `popup.fields` (pole wiersza: pole formularza).

5. **Zdarzenia dialogu:**

   | Zdarzenie | Wywołanie |
   | --- | --- |
   | onLoad | `window.dialog.afterPrepare();` |
   | onSave | `if(!beforeSave()) { return false; }` |
   | onSubmit | `if(!beforeSend()) { return false; }` |

   W `dialog.afterPrepare()` zostaw `init()` tylko dla tabel, które są na formularzu.

6. **Dane z bazy (opcjonalnie):** dodaj `PHP/GetPosition.php` jako funkcję dialogową, uzupełnij nazwę tabeli i kolumny w SQL, a wynik przekaż do tabeli:

   ```javascript
   jr_execute_dialog_function('GetPosition', { id: jr_get_value('DocumentId') },
       (success) => window.eDataTables.get('items').setData(JSON.parse(success?.result?.rows || '[]')),
       (error) => window.eGlob.phpFunctionFailed(error)
   );
   ```

Tryb popup wymaga `ePopUp` i `eVali` na formularzu.

Opis działania i pozostałe opcje: artykuł "Tworzenie modyfikowalnych tabel przy użyciu biblioteki DataTables" na e-MSI WIKI.
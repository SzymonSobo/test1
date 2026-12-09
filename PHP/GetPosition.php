<?php

/**
 * Zwraca pozycje do tabeli eDataTables w formacie JSON.
 * Funkcja dialogowa "GetPosition". Parametr: id - identyfikator.
 */
class className extends JobRouter\Engine\Runtime\PhpFunction\DialogFunction
{
    /** Wartość checkboxa zaznaczonego. */
    private const YES = 'TAK';

    /** Wartość checkboxa niezaznaczonego. */
    private const NO = 'NIE';

    /**
     * Pobiera pozycje dokumentu.
     */
    public function execute($rowId = null): void
    {
        try {
            $documentId = $this->getParameter('id');

            if ($documentId === '') {
                $this->setReturnValue('rows', json_encode([]));
                return;
            }

            $rows = $this->fetchRows($documentId);

            $this->setReturnValue('rows', json_encode($rows, JSON_UNESCAPED_UNICODE));
            $this->setReturnValue('count', count($rows));
        } catch (\Throwable $e) {
            $this->error(__FUNCTION__ . ': Błąd pobierania pozycji: ' . $e->getMessage());
            $this->setReturnValue('rows', json_encode([]));
            $this->setReturnValue('error', 'Nie udało się pobrać pozycji.');
        }
    }

    /**
     * Pobiera wiersze z bazy.
     */
    private function fetchRows(string $documentId): array
    {
        $jobDB = $this->getJobDB();

        $sql = 'SELECT id, ItemIndex, Name, Unit, Quantity, Price, Active, DeliveryDate, Notes
                FROM TABLE_NAME WITH(NOLOCK)
                WHERE DocumentId = :documentId
                ORDER BY id';

        $result = $jobDB->preparedSelect($sql, ['documentId' => $documentId]);

        if ($result === false) {
            throw new \RuntimeException('Zapytanie SQL zakończone błędem.');
        }

        $rows = [];
        foreach (($jobDB->fetchAll($result) ?: []) as $row) {
            $rows[] = $this->mapRow($row);
        }

        return $rows;
    }

    /**
     * Mapuje wiersz z bazy na wiersz tabeli.
     */
    private function mapRow(array $row): array
    {
        return [
            'row_id'       => (int)$row['id'],
            'Index'        => (string)($row['ItemIndex'] ?? ''),
            'Name'         => (string)($row['Name'] ?? ''),
            'Unit'         => (string)($row['Unit'] ?? ''),
            'Quantity'     => $row['Quantity'] !== null ? (float)$row['Quantity'] : null,
            'Price'        => $row['Price'] !== null ? (float)$row['Price'] : null,
            'Active'       => ((int)($row['Active'] ?? 0) === 1) ? self::YES : self::NO,
            'DeliveryDate' => !empty($row['DeliveryDate']) ? substr((string)$row['DeliveryDate'], 0, 10) : '',
            'Notes'        => (string)($row['Notes'] ?? ''),
        ];
    }
}

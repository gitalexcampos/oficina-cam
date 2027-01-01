//! Resolver values from configurationWorkMessage at fe9df17. Verified against
//! the original source by tests/parity/f4/configurations.mjs.
use super::Error;
pub const LANGUAGES: [&str; 10] = [
    "pt", "en", "es", "de", "it", "fr", "ru", "tr", "pl", "zh-TW",
];

const STOCK_ORDER: [&str; 10] = [
    concat!(
        "Mantenha a configuração de origem do estoque antes das dependentes. Inclua a origem na importação ou ",
        "desligue o vínculo antes de mover ou excluir.",
    ),
    concat!(
        "Keep the stock source before its dependents. Include the source when importing or disconnect it before ",
        "moving or deleting.",
    ),
    concat!(
        "Mantenga el origen del material antes de sus dependientes. Inclúyalo en la importación o desvincúlelo ",
        "antes de moverlo o eliminarlo.",
    ),
    concat!(
        "Die Rohteilquelle muss vor den abhängigen Aufspannungen stehen. Quelle mit importieren oder vor dem ",
        "Verschieben oder Löschen trennen.",
    ),
    concat!(
        "Mantenere la sorgente del grezzo prima delle configurazioni dipendenti. Importarla insieme o scollegarla ",
        "prima di spostarla o eliminarla.",
    ),
    concat!(
        "Gardez la source du brut avant les configurations dépendantes. Importez-la avec elles ou dissociez-la ",
        "avant de la déplacer ou de la supprimer.",
    ),
    concat!(
        "Источник заготовки должен предшествовать зависимым установам. Включите его в импорт или разорвите связь ",
        "перед перемещением или удалением.",
    ),
    concat!(
        "Kütük kaynağını ona bağlı kurulumlardan önce tutun. İçe aktarırken kaynağı da ekleyin. Taşımadan veya ",
        "silmeden önce bağlantısını kaldırın.",
    ),
    concat!(
        "Zachowaj konfigurację źródłową materiału przed konfiguracjami zależnymi. Uwzględnij źródło przy imporcie ",
        "albo rozłącz powiązanie przed przeniesieniem lub usunięciem.",
    ),
    "素材來源的加工設定必須排在依賴它的加工設定之前。匯入時請一併納入來源，或在移動或刪除前先中斷連結。",
];

const STOCK_UNSUPPORTED: [&str; 10] = [
    "Não é possível transferir o estoque desta operação. Use um bloco novo.",
    "This operation’s stock cannot be transferred. Use fresh stock.",
    "No se puede transferir el material de esta operación. Use material nuevo.",
    "Rohteilübernahme für diesen Vorgang nicht möglich. Neues Rohteil verwenden.",
    "Impossibile trasferire il grezzo per questa operazione. Usare un grezzo nuovo.",
    "Transfert du brut impossible pour cette opération. Utilisez un nouveau brut.",
    "Перенос заготовки для этой операции невозможен. Используйте новую заготовку.",
    "Bu operasyondan kalan malzeme aktarılamaz. Yeni kütük kullanın.",
    "Nie można przenieść materiału z tej operacji. Użyj nowego półfabrykatu.",
    "此作業的素材無法轉移。請使用新的素材。",
];

const STOCK_INCOMPATIBLE: [&str; 10] = [
    "Confira se peça, orientação, bloco, fixadores e porta-ferramenta coincidem. Não vire nem reposicione a peça.",
    "Check part, orientation, stock, fixtures and holder. Do not flip or move the workpiece.",
    "Compruebe pieza, orientación, material, fijaciones y portaherramientas. No gire ni mueva la pieza.",
    "Teil, Ausrichtung, Rohteil, Spannmittel und Halter prüfen. Werkstück nicht wenden oder verschieben.",
    "Verificare pezzo, orientamento, grezzo, staffaggi e portautensile. Non capovolgere o spostare il pezzo.",
    concat!(
        "Vérifiez la pièce, son orientation, le brut, les bridages et le porte-outil. Ne retournez pas et ne ",
        "déplacez pas la pièce.",
    ),
    "Проверьте деталь, ориентацию, заготовку, крепления и держатель. Не перемещайте и не переворачивайте деталь.",
    concat!(
        "Parçayı, yönü, kütüğü, bağlama elemanlarını ve takım tutucuyu kontrol edin. İş parçasını çevirmeyin veya ",
        "taşımayın.",
    ),
    concat!(
        "Sprawdź, czy część, orientacja, półfabrykat, mocowania i oprawka są zgodne. Nie odwracaj ani nie ",
        "przestawiaj części.",
    ),
    "請檢查工件、擺放方向、素材、夾治具與刀把是否一致。請勿翻轉或移動工件。",
];

const STOCK_RECALCULATE: [&str; 10] = [
    "Conclua a edição e recalcule as operações desta configuração primeiro.",
    "Finish editing and recalculate this setup’s operations first.",
    "Termine de editar y recalcule primero las operaciones de esta configuración.",
    "Zuerst Bearbeitung abschließen und Vorgänge dieser Aufspannung neu berechnen.",
    "Terminare le modifiche e ricalcolare prima le operazioni di questa configurazione.",
    "Terminez les modifications et recalculez d’abord les opérations de cette configuration.",
    "Завершите редактирование и сначала пересчитайте операции этого установа.",
    "Önce düzenlemeyi bitirin ve bu kurulumun operasyonlarını yeniden hesaplayın.",
    "Najpierw zakończ edycję i przelicz ponownie operacje tej konfiguracji.",
    "請先完成編輯，並重新計算此加工設定的作業。",
];

const STOCK_MISSING: [&str; 10] = [
    "Inclua todas as operações das configurações de origem do estoque, em ordem.",
    "Include every operation of the stock source setups in order.",
    "Incluya todas las operaciones de las configuraciones de origen del material en orden.",
    "Alle Vorgänge der Rohteilquellen der Reihe nach einbeziehen.",
    "Includere in ordine tutte le operazioni delle configurazioni di origine del grezzo.",
    "Incluez dans l’ordre toutes les opérations des configurations sources du brut.",
    "Включите по порядку все операции установов, задающих заготовку.",
    "Kütüğü sağlayan kurulumların tüm operasyonlarını sırayla ekleyin.",
    "Uwzględnij po kolei wszystkie operacje konfiguracji źródłowych materiału.",
    "請依序納入素材來源加工設定中的所有作業。",
];

const INCOMPATIBLE_OFFSET: [&str; 10] = [
    "O pós selecionado não aceita esta origem. Troque a origem ou o pós antes de exportar.",
    "This post does not support the work offset. Change the offset or post before exporting.",
    "Este posprocesador no admite este origen. Cambie el origen o el posprocesador antes de exportar.",
    "Dieser Postprozessor unterstützt diesen Nullpunkt nicht. Vor dem Export Nullpunkt oder Postprozessor wechseln.",
    "Il post-processore non supporta questa origine. Cambia origine o post-processore prima di esportare.",
    concat!(
        "Ce post-processeur ne prend pas en charge cette origine. Changez d’origine ou de post-processeur avant ",
        "l’exportation.",
    ),
    "Постпроцессор не поддерживает эту рабочую систему координат. Перед экспортом смените её или постпроцессор.",
    "Bu post işlemci iş parçası sıfırını desteklemiyor. Dışa aktarmadan önce sıfırı veya post işlemciyi değiştirin.",
    "Wybrany postprocesor nie obsługuje tej bazy. Zmień bazę lub postprocesor przed eksportem.",
    "此後處理器不支援此工件座標系。匯出前請變更工件座標系或後處理器。",
];

impl Error {
    pub fn stock_message(self, language: &str, setup: &str, operation: &str) -> Option<String> {
        let i = LANGUAGES.iter().position(|s| *s == language).unwrap_or(1);
        let message = match self {
            Self::StockOrder => STOCK_ORDER[i],
            Self::StockUnsupported => STOCK_UNSUPPORTED[i],
            Self::StockIncompatible => STOCK_INCOMPATIBLE[i],
            Self::StockRecalculate => STOCK_RECALCULATE[i],
            Self::StockMissing => STOCK_MISSING[i],
            Self::IncompatibleOffset => INCOMPATIBLE_OFFSET[i],
            _ => return None,
        };
        Some(
            [setup, operation, message]
                .into_iter()
                .filter(|s| !s.is_empty())
                .collect::<Vec<_>>()
                .join(" · "),
        )
    }
}

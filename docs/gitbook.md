# Sincronización con GitBook

La documentación se mantiene en el repositorio. `.gitbook.yaml` establece `docs/` como raíz y `docs/SUMMARY.md` define la navegación. GitHub Actions valida el índice y los enlaces locales.

Para activar la sincronización alojada, abre o crea un espacio para eCOMERCE en GitBook. Desde **Git Sync**, conecta exclusivamente el repositorio `meneses1111/eCOMERCE`, selecciona `main` e importa desde GitHub. Mantén el espacio privado mientras se decide la audiencia. La importación y la publicación de un sitio son acciones distintas en GitBook.

Comprueba que Inicio, Requisitos, Arquitectura, Base de datos, Manual y Pruebas estén presentes después de importar. Actualiza los documentos por pull request. [Guía oficial de Git Sync](https://gitbook.com/docs/guides/editing-and-publishing-documentation/import-or-migrate-your-content-to-gitbook-with-git-sync)

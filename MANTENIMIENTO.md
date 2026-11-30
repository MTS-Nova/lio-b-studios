# Modo mantenimiento
Para activarlo, editá `mantenimiento.json`: poné `"activo": true` (dejá el mensaje que quieras mostrar) y hacé commit/push; la URL de la web no cambia.
Para desactivarlo, volvé a poner `"activo": false` y hacé commit/push: la landing se muestra normal automáticamente.
`mantenimiento.html` es una página directa de respaldo con el mismo contenido visual, accesible en `/mantenimiento.html`.
El overlay cubre toda la pantalla por encima de la watermark y bloquea el scroll mientras esté activo.

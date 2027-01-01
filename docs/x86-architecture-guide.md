# Guía de arquitectura x86 (IA-32 / Intel 64)

Esta guía incorpora al proyecto una ruta de aprendizaje basada en el catálogo técnico de **ia32-doc**. Está pensada para entender registros, memoria, interrupciones y virtualización antes de desarrollar herramientas de bajo nivel.

> Esta documentación es educativa. No reemplaza los manuales oficiales del fabricante ni constituye una auditoría de seguridad.

## Recurso original

- [ia32-doc](https://github.com/ia32-doc/ia32-doc): transcribe definiciones de los manuales Intel a YAML y genera cabeceras C.
- El README del proyecto original declara licencia **MIT**; revisa siempre el archivo de licencia del repositorio antes de redistribuir código.
- La documentación original indica que está basada principalmente en los manuales Intel de mayo de 2018 y advierte que puede contener omisiones o errores.

## Temas principales

1. **Registros de control:** CR0, CR3, CR4 y CR8; configuración de modos de CPU y paginación.
2. **CPUID:** identificación de capacidades del procesador y funciones disponibles.
3. **MSR:** registros específicos del modelo; deben consultarse según el modelo y la documentación vigente.
4. **Paginación:** entradas PML4E, PDPTE, PDE y PTE, permisos y traducción de direcciones.
5. **Descriptores:** GDT, LDT, IDT y TSS.
6. **Interrupciones:** APIC y configuración de entrega de interrupciones.
7. **Virtualización:** conceptos EPT y VMCS asociados a Intel VMX.
8. **Banderas y memoria:** EFLAGS y tipos de memoria UC, WC, WT, WP y WB.

## Ruta de aprendizaje recomendada

- [ ] Diferenciar modo real, protegido y long mode.
- [ ] Entender niveles de privilegio y anillos de protección.
- [ ] Estudiar CPUID antes de asumir que una característica existe.
- [ ] Aprender traducción de direcciones y permisos de páginas.
- [ ] Comprender GDT, IDT y el ciclo de atención de interrupciones.
- [ ] Estudiar APIC y temporizadores.
- [ ] Leer la documentación de VMX antes de experimentar con hipervisores.
- [ ] Contrastar cada definición con el manual Intel correspondiente a la generación de CPU.

## Uso responsable de las definiciones

- Trata los YAML y las cabeceras generadas como material de referencia, no como verdad absoluta.
- Valida nombres, tamaños, campos reservados y disponibilidad por familia/modelo contra el manual oficial.
- No leas ni escribas MSR, registros de control o memoria física desde un sistema en producción sin comprender el impacto.
- No ejecutes binarios, controladores ni código desconocido para "probar" una definición.
- Mantén las pruebas de bajo nivel en una máquina virtual o equipo de laboratorio aislado y con copias de seguridad.
- No uses valores de ejemplo como configuración universal: muchos registros tienen bits reservados o dependientes del modelo.

## Alcance de la integración

Esta incorporación añade documentación y enlaces de referencia; **no copia ni ejecuta** el código del proyecto original, no instala controladores y no modifica el comportamiento del pipeline de generación de vídeo.

## Referencias

- [Repositorio ia32-doc](https://github.com/ia32-doc/ia32-doc)
- [Intel Software Developer Manuals](https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html)
- [Intel Intrinsics Guide](https://www.intel.com/content/www/us/en/docs/intrinsics-guide/index.html)

# Triaje defensivo de manipulación de antivirus

El script antivirus_triage.py analiza un JSON exportado con eventos normalizados. Busca escritura de memoria, creación de hilos remotos, apertura de procesos, carga de módulos y cambios de servicio cuando el proceso objetivo coincide con una lista de procesos antivirus.

Ejemplo de entrada:

```json
[
  {"target_process": "MsMpEng.exe", "operation": "WriteProcessMemory"}
]
```

Ejecución:

```bash
python labs/antivirus_triage.py eventos.json
```

Es análisis offline de solo lectura: no enumera procesos, inyecta código, suplanta firmas, modifica servicios ni cambia configuraciones. Los indicadores pueden producir falsos positivos y no demuestran infección; correlaciona con EDR, firma del ejecutable, usuario y árbol de procesos.

Referencia: [IAmAntimalware](https://github.com/TwoSevenOneT/IAmAntimalware). Su descripción trata técnicas de inyección en antivirus; no se copió código y no se encontró licencia declarada en el repositorio.

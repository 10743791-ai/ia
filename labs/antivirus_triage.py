"""Triaje defensivo offline. No inspecciona procesos ni modifica el sistema."""
import argparse, json
from pathlib import Path

TERMS = {
 "remote_thread": ("CreateRemoteThread", "NtCreateThreadEx"),
 "memory_write": ("WriteProcessMemory", "NtWriteVirtualMemory"),
 "process_access": ("OpenProcess", "PROCESS_VM_WRITE", "PROCESS_CREATE_THREAD"),
 "service_change": ("ChangeServiceConfig", "service_config_changed"),
 "module_load": ("LoadLibrary", "module_loaded"),
}

def analyze_events(events, protected_processes=None):
    if not isinstance(events, list): raise ValueError("La entrada debe ser una lista.")
    protected = {x.casefold() for x in (protected_processes or ["MsMpEng.exe", "avp.exe", "ekrn.exe"])}
    findings = []
    for number, event in enumerate(events, 1):
        if not isinstance(event, dict): raise ValueError(f"Evento #{number} inválido.")
        process, operation = event.get("target_process", ""), event.get("operation", "")
        if not isinstance(process, str) or not isinstance(operation, str):
            raise ValueError(f"Evento #{number}: campos de texto requeridos.")
        if process.casefold() not in protected: continue
        matches = [key for key, values in TERMS.items() if any(v.casefold() in operation.casefold() for v in values)]
        if matches:
            findings.append({"event": number, "severity": "HIGH" if {"remote_thread", "memory_write"} & set(matches) else "MEDIUM",
             "target_process": process, "operation": operation, "indicators": matches,
             "message": "Investigar origen, firma y árbol de procesos; el indicador no confirma malware."})
    return findings

def main():
    parser = argparse.ArgumentParser(description="Analiza eventos JSON exportados; no toca procesos.")
    parser.add_argument("events", type=Path); args = parser.parse_args()
    try:
        events = json.loads(args.events.read_text(encoding="utf-8"))
        result = analyze_events(events)
    except (OSError, json.JSONDecodeError, ValueError) as exc: parser.exit(2, f"Error: {exc}\n")
    print(json.dumps({"mode": "offline-read-only", "findings": result}, ensure_ascii=False, indent=2))

if __name__ == "__main__": main()

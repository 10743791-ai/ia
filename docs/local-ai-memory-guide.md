# Memoria local para agentes de IA

El laboratorio local_memory.py usa un archivo JSONL local. Solo guarda texto enviado explícitamente; no captura conversaciones ni transmite datos.

Ejemplos:

```bash
python labs/local_memory.py add "El proyecto usa Node y Python" --tag proyecto
python labs/local_memory.py search "Python"
python labs/local_memory.py export backup-memory.json
python labs/local_memory.py delete ID_DEL_RECUERDO
```

## Privacidad y límites

- No realiza llamadas de red ni ofrece un servidor MCP.
- Intenta aplicar permisos 0600 en sistemas compatibles.
- **No cifra el archivo**: no guardes contraseñas, claves API ni datos sensibles.
- El borrado lógico no garantiza eliminación forense de copias de seguridad.
- La búsqueda es lexical, no semántica; no utiliza embeddings ni LLM.

Referencia conceptual: [iai-personal-memory-engine](https://github.com/CodeAbra/iai-personal-memory-engine), con licencia MIT. Este laboratorio es una implementación educativa independiente y no copia su código. Consulta la [licencia original](https://github.com/CodeAbra/iai-personal-memory-engine/blob/main/LICENSE).

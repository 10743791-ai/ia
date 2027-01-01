"""Auditor local y de solo lectura para documentos JSON de políticas AWS IAM.

No usa credenciales, no llama a AWS, no despliega recursos y no ejecuta Terraform.
"""
import argparse
import json
from pathlib import Path


HIGH_IMPACT_PREFIXES = (
    "iam:passrole",
    "iam:attach",
    "iam:put",
    "iam:createaccesskey",
    "iam:createloginprofile",
    "iam:updateassumerolepolicy",
    "iam:createservice",
    "iam:delete",
    "iam:setdefaultpolicyversion",
    "iam:createpolicyversion",
)


def _as_list(value, field):
    if isinstance(value, str):
        return [value]
    if isinstance(value, list) and all(isinstance(item, str) for item in value):
        return value
    raise ValueError(f"El campo {field} debe ser texto o una lista de textos.")


def analyze_policy(policy):
    """Devuelve hallazgos estáticos; un hallazgo requiere revisión, no prueba explotación."""
    if not isinstance(policy, dict):
        raise ValueError("La política debe ser un objeto JSON.")
    statements = policy.get("Statement")
    if isinstance(statements, dict):
        statements = [statements]
    if not isinstance(statements, list) or not statements:
        raise ValueError("La política debe incluir Statement como objeto o lista no vacía.")

    findings = []
    for index, statement in enumerate(statements, start=1):
        if not isinstance(statement, dict):
            raise ValueError(f"Statement #{index} debe ser un objeto.")
        effect = statement.get("Effect")
        if effect not in ("Allow", "Deny"):
            raise ValueError(f"Statement #{index} requiere Effect Allow o Deny.")
        if effect == "Deny":
            continue

        if "NotAction" in statement:
            findings.append({
                "statement": index,
                "risk": "REVIEW",
                "severity": "HIGH",
                "message": "NotAction requiere revisión manual: el alcance permitido depende de las acciones excluidas.",
                "condition_present": "Condition" in statement,
            })
            continue
        if "Action" not in statement or "Resource" not in statement:
            raise ValueError(f"Statement #{index} debe incluir Action y Resource.")

        actions = [item.strip().lower() for item in _as_list(statement["Action"], "Action")]
        resources = _as_list(statement["Resource"], "Resource")
        wildcard_action = any(action == "*" or action.endswith(":*") for action in actions)
        wildcard_resource = any(resource.strip() == "*" for resource in resources)
        high_impact = any(
            action == prefix or (prefix.endswith(":") and action.startswith(prefix))
            for action in actions for prefix in HIGH_IMPACT_PREFIXES
        )

        if wildcard_action and wildcard_resource:
            severity = "CRITICAL"
            message = "Permite todas las acciones sobre todos los recursos. Reduce acciones y recursos al mínimo necesario."
        elif wildcard_action:
            severity = "HIGH"
            message = "Incluye acciones comodín. Sustituye el comodín por las acciones estrictamente necesarias."
        elif high_impact and wildcard_resource:
            severity = "HIGH"
            message = "Incluye acciones IAM de alto impacto sobre todos los recursos. Restringe el recurso y revisa condiciones."
        elif high_impact:
            severity = "MEDIUM"
            message = "Incluye acciones IAM de alto impacto. Verifica alcance, condiciones y necesidad del permiso."
        elif wildcard_resource:
            severity = "MEDIUM"
            message = "Permite acceso sobre todos los recursos. Restringe Resource a los ARN necesarios."
        else:
            continue

        findings.append({
            "statement": index,
            "risk": "OVERLY_BROAD_PERMISSION" if wildcard_action or wildcard_resource else "SENSITIVE_IAM_ACTION",
            "severity": severity,
            "message": message,
            "condition_present": "Condition" in statement,
            "actions": actions,
            "resources": resources,
        })
    return findings


def main():
    parser = argparse.ArgumentParser(description="Analiza una política IAM JSON local sin conectarse a AWS.")
    parser.add_argument("policy", type=Path, help="Ruta al archivo JSON de política")
    parser.add_argument("--json", action="store_true", dest="as_json", help="Imprime el informe en JSON")
    args = parser.parse_args()

    try:
        with args.policy.open("r", encoding="utf-8") as handle:
            policy = json.load(handle)
        findings = analyze_policy(policy)
    except (OSError, json.JSONDecodeError, ValueError) as error:
        parser.exit(2, f"Error: {error}\n")

    report = {
        "mode": "read-only-local-analysis",
        "aws_connection": False,
        "finding_count": len(findings),
        "findings": findings,
    }
    if args.as_json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    elif not findings:
        print("No se encontraron patrones de riesgo en las reglas comprobadas.")
        print("Esto no demuestra que la política sea segura; revisa contexto y permisos efectivos.")
    else:
        for finding in findings:
            print(f"[{finding['severity']}] Declaración #{finding['statement']}: {finding['message']}")
        print("Revisión estática solamente; no se ha accedido a AWS ni probado la política.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

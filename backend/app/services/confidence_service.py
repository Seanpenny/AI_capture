def score_field(value: str, validation_status: str):
    base = 0.5
    if value:
        base += 0.3
    if validation_status == "valid":
        base += 0.15
    if validation_status == "invalid":
        base -= 0.2
    return min(max(base, 0.2), 1.0)


def document_confidence(field_scores):
    if not field_scores:
        return 0.0
    return sum(field_scores) / len(field_scores)

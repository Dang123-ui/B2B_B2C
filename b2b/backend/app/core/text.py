import unicodedata


def normalize(text: str) -> str:
    """Bỏ dấu tiếng Việt, viết thường, gộp khoảng trắng: "Nước Ép  Quýt" -> "nuoc ep quyt"."""
    decomposed = unicodedata.normalize("NFD", text.replace("đ", "d").replace("Đ", "D"))
    stripped = "".join(c for c in decomposed if unicodedata.category(c) != "Mn")
    return " ".join(stripped.lower().split())

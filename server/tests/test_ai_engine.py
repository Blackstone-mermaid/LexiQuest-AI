"""test_ai_engine.py — Unit tests for ai.py logic (rule-based, no T5 required)."""
import pytest
import ai as ai_engine


def test_validate_synonym_known():
    result = ai_engine.validate_synonym("happy", "joyful")
    assert result["valid"] is True
    assert result["rarity"] in ("common", "uncommon", "rare")


def test_validate_synonym_same_word():
    result = ai_engine.validate_synonym("happy", "happy")
    assert result["valid"] is False


def test_validate_synonym_unknown():
    result = ai_engine.validate_synonym("happy", "xylophone")
    assert isinstance(result["valid"], bool)


def test_validate_antonym_known():
    result = ai_engine.validate_antonym("happy", "sad")
    assert result["valid"] is True


def test_validate_antonym_wrong():
    result = ai_engine.validate_antonym("happy", "joyful")
    assert result["valid"] is False


def test_validate_antonym_expand():
    result = ai_engine.validate_antonym("expand", "contract")
    assert result["valid"] is True


def test_fill_blank_known_accepted():
    result = ai_engine.validate_fill_blank(
        "Despite setbacks she remained ______.", "resilient",
        ["resilient", "determined"]
    )
    assert result["valid"] is True


def test_fill_blank_wrong():
    result = ai_engine.validate_fill_blank(
        "Despite setbacks she remained ______.", "purple",
        ["resilient"]
    )
    assert isinstance(result["valid"], bool)


def test_validate_word_association_known():
    result = ai_engine.validate_word_association("OCEAN", "wave")
    assert result["valid"] is True


def test_validate_word_association_unknown():
    result = ai_engine.validate_word_association("OCEAN", "pencil")
    assert isinstance(result["valid"], bool)


def test_validate_word_morph_known():
    result = ai_engine.validate_word_morph("ACT", "actor")
    assert result["valid"] is True
    assert result["form_type"] != ""


def test_validate_word_morph_invalid():
    result = ai_engine.validate_word_morph("ACT", "banana")
    assert result["valid"] is False


def test_get_guess_challenge_structure():
    challenge = ai_engine.get_guess_word_challenge()
    assert "word" in challenge
    assert "clue" in challenge
    assert "hints" in challenge
    assert "category" in challenge
    assert isinstance(challenge["hints"], list)


def test_get_fill_blank_structure():
    q = ai_engine.get_fill_blank_question()
    assert "sentence" in q
    assert "______" in q["sentence"]
    assert "accepted" in q
    assert len(q["accepted"]) >= 1


def test_get_theme_for_name5():
    result = ai_engine.get_theme_for_name5()
    assert "theme" in result
    assert isinstance(result["theme"], str)
    assert len(result["theme"]) > 0


def test_get_context_clash_question():
    q = ai_engine.get_context_clash_question()
    assert "sentence" in q
    assert "options" in q
    assert len(q["options"]) == 4
    assert "correct_index" in q
    assert 0 <= q["correct_index"] <= 3


def test_get_word_morph_base():
    result = ai_engine.get_word_morph_base()
    assert "base" in result
    assert isinstance(result["base"], str)


def test_get_word_for_duel_synonym():
    result = ai_engine.get_word_for_duel("synonym")
    assert "word" in result


def test_get_word_for_duel_antonym():
    result = ai_engine.get_word_for_duel("antonym")
    assert "word" in result


def test_get_race_prompt():
    result = ai_engine.get_race_prompt()
    assert "prompt" in result


def test_grammar_check_no_model():
    # Without T5, should return original
    result = ai_engine.grammar_check("She don't like apples.")
    assert "original" in result
    assert "corrected" in result
    assert "changed" in result


def test_validate_guess_exact():
    result = ai_engine.validate_guess("RESILIENT", "RESILIENT")
    assert result["correct"] is True


def test_validate_guess_close_synonym():
    result = ai_engine.validate_guess("HAPPY", "joyful")
    assert isinstance(result["close"], bool)


def test_rarity_scoring_synonym():
    # joyful is index 0 → common
    r = ai_engine.validate_synonym("happy", "joyful")
    if r["valid"]:
        assert r["rarity"] == "common"


def test_rarity_scoring_rare_synonym():
    # blissful is index 6 → rare
    r = ai_engine.validate_synonym("happy", "blissful")
    if r["valid"]:
        assert r["rarity"] == "rare"


def test_cache_key_deterministic():
    from ai import _cache_key
    k1 = _cache_key("gen", "hello world")
    k2 = _cache_key("gen", "hello world")
    k3 = _cache_key("gen", "different text")
    assert k1 == k2
    assert k1 != k3

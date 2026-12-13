"""
ai.py — T5-small integration for all LexiQuest game modes.

Strategy:
  - Load T5-small ONCE at startup (lazy singleton).
  - Use prompt-engineering to steer T5 toward vocabulary tasks.
  - Cache results with LRU cache to avoid redundant inference.
  - Provide deterministic fallback logic when T5 output is ambiguous.
  - All public functions are sync (called from async routes via run_in_executor).
"""
import os
import re
import random
import hashlib
import functools
from typing import Optional
from threading import Lock

from loguru import logger
from cachetools import LRUCache
from dotenv import load_dotenv

load_dotenv()

MODEL_NAME = os.getenv("MODEL_NAME", "t5-small")
MODEL_CACHE_DIR = os.getenv("MODEL_CACHE_DIR", "./model_cache")
MAX_CACHE_SIZE = int(os.getenv("MAX_CACHE_SIZE", "512"))

# ── Singleton model state ──────────────────────────────────────────────────────
_model = None
_tokenizer = None
_model_lock = Lock()
_result_cache: LRUCache = LRUCache(maxsize=MAX_CACHE_SIZE)

# ── Vocabulary knowledge bases (used as fallback + augmentation) ──────────────
SYNONYM_MAP: dict[str, list[str]] = {
    "happy": ["joyful","cheerful","elated","content","delighted","pleased","blissful"],
    "sad": ["sorrowful","melancholy","dejected","gloomy","mournful","forlorn"],
    "brave": ["courageous","valiant","bold","fearless","intrepid","dauntless"],
    "fast": ["swift","rapid","quick","speedy","fleet","brisk","hasty"],
    "slow": ["sluggish","leisurely","gradual","unhurried","plodding","languid"],
    "big": ["large","huge","enormous","vast","immense","colossal","gigantic"],
    "small": ["tiny","minute","petite","miniature","diminutive","compact"],
    "smart": ["intelligent","clever","astute","brilliant","shrewd","perceptive"],
    "old": ["ancient","aged","elderly","venerable","antique","archaic"],
    "new": ["novel","fresh","recent","modern","contemporary","nascent"],
    "good": ["excellent","superior","admirable","commendable","virtuous","fine"],
    "bad": ["terrible","awful","dreadful","poor","inferior","wretched"],
    "strong": ["powerful","robust","sturdy","mighty","potent","stalwart"],
    "weak": ["feeble","frail","fragile","delicate","infirm","powerless"],
    "beautiful": ["gorgeous","stunning","exquisite","radiant","lovely","sublime"],
    "ugly": ["hideous","repulsive","unsightly","grotesque","homely"],
    "calm": ["serene","tranquil","placid","composed","peaceful","unruffled"],
    "angry": ["furious","irate","incensed","livid","wrathful","indignant"],
    "wise": ["sagacious","prudent","judicious","discerning","sage","astute"],
    "brave": ["courageous","valiant","bold","heroic","intrepid","gallant"],
    "kind": ["benevolent","compassionate","generous","gracious","charitable"],
    "cruel": ["merciless","ruthless","heartless","sadistic","brutal","vicious"],
    "honest": ["truthful","sincere","candid","forthright","genuine","frank"],
    "lazy": ["indolent","lethargic","slothful","idle","sluggish","inert"],
    "silent": ["quiet","hushed","mute","still","noiseless","soundless"],
    "ancient": ["primordial","archaic","prehistoric","antediluvian","hoary"],
    "vast": ["immense","boundless","enormous","expansive","infinite","limitless"],
    "gentle": ["tender","mild","soft","delicate","meek","benign","docile"],
    "fierce": ["ferocious","savage","vicious","ruthless","intense","violent"],
}

ANTONYM_MAP: dict[str, list[str]] = {
    "happy": ["sad","miserable","unhappy","sorrowful","dejected"],
    "sad": ["happy","joyful","cheerful","elated","gleeful"],
    "brave": ["cowardly","timid","fearful","craven","pusillanimous"],
    "fast": ["slow","sluggish","leisurely","unhurried","plodding"],
    "slow": ["fast","swift","rapid","quick","speedy"],
    "big": ["small","tiny","little","minute","diminutive"],
    "small": ["big","large","huge","enormous","colossal"],
    "smart": ["foolish","stupid","ignorant","dull","obtuse"],
    "old": ["new","young","fresh","recent","modern"],
    "new": ["old","ancient","dated","obsolete","archaic"],
    "good": ["bad","evil","wicked","terrible","awful"],
    "bad": ["good","excellent","virtuous","admirable","fine"],
    "strong": ["weak","feeble","frail","powerless","fragile"],
    "weak": ["strong","powerful","robust","sturdy","mighty"],
    "beautiful": ["ugly","hideous","unsightly","grotesque","homely"],
    "ugly": ["beautiful","gorgeous","stunning","attractive","lovely"],
    "calm": ["agitated","turbulent","frantic","anxious","restless"],
    "angry": ["calm","serene","peaceful","content","pleased"],
    "love": ["hate","despise","loathe","abhor","detest"],
    "expand": ["contract","shrink","reduce","diminish","compress"],
    "build": ["destroy","demolish","dismantle","raze","ruin"],
    "peace": ["war","conflict","turmoil","strife","hostility"],
    "courage": ["cowardice","timidity","fear","pusillanimity"],
    "light": ["darkness","shadow","gloom","obscurity","murk"],
    "truth": ["falsehood","lie","deception","untruth","fiction"],
    "ancient": ["modern","contemporary","recent","new","current"],
    "loud": ["quiet","soft","silent","hushed","muted"],
    "cruel": ["kind","gentle","benevolent","compassionate","merciful"],
    "generous": ["stingy","miserly","greedy","selfish","parsimonious"],
    "simple": ["complex","complicated","intricate","elaborate","sophisticated"],
}

THEME_WORDS: dict[str, list[str]] = {
    "OCEAN": ["wave","tide","coral","abyss","current","nautical","salinity","plankton","trench","bioluminescence","shore","maritime"],
    "SPACE": ["galaxy","nebula","asteroid","cosmos","orbit","quasar","pulsar","supernova","stellar","interstellar","void","celestial"],
    "FOREST": ["canopy","undergrowth","deciduous","conifer","foliage","fauna","flora","biodiversity","undergrowth","sapwood","grove"],
    "MUSIC": ["melody","harmony","rhythm","tempo","cadence","crescendo","sonata","symphony","treble","vibrato","timbre","resonance"],
    "FIRE": ["blaze","inferno","ember","conflagration","ignition","combustion","smolder","incandescence","pyre","scorch","flicker"],
    "MIND": ["cognition","perception","consciousness","subconscious","intuition","deliberation","synaptic","neural","cerebral","psyche"],
    "WINTER": ["frost","blizzard","hibernation","solstice","arctic","crystalline","glacial","tundra","icy","sleet","permafrost"],
    "CITY": ["metropolis","urban","skyline","boulevard","architecture","infrastructure","municipality","borough","suburb","district"],
    "WAR": ["conflict","siege","battalion","strategy","fortification","offensive","reconnaissance","casualty","armistice","valor"],
    "JOURNEY": ["expedition","odyssey","pilgrimage","traverse","voyage","sojourn","excursion","wayfarer","itinerary","quest"],
}

FILL_BLANK_QUESTIONS = [
    {"sentence": "Despite many setbacks, she remained ______ and never gave up.", "accepted": ["resilient","determined","persistent","steadfast","tenacious","unwavering"], "category": "Character", "word": "resilient", "definition": "able to recover quickly from difficulties"},
    {"sentence": "The speaker's ______ voice filled the concert hall beautifully.", "accepted": ["mellifluous","melodious","harmonious","euphonious","lyrical","dulcet"], "category": "Sound", "word": "mellifluous", "definition": "sweet or musical; pleasant to hear"},
    {"sentence": "His ______ behavior toward the CEO irritated his colleagues.", "accepted": ["sycophantic","obsequious","fawning","servile","ingratiating"], "category": "Behavior", "word": "sycophantic", "definition": "acting obsequiously toward someone powerful"},
    {"sentence": "The spring flowers are ______, blooming for only a few days.", "accepted": ["ephemeral","fleeting","transient","transitory","momentary","brief"], "category": "Time", "word": "ephemeral", "definition": "lasting for a very short time"},
    {"sentence": "The cave system was so ______ that explorers needed GPS to navigate.", "accepted": ["labyrinthine","complex","intricate","convoluted","byzantine","tortuous"], "category": "Complexity", "word": "labyrinthine", "definition": "complicated and confusing in structure"},
    {"sentence": "Her ______ smile revealed genuine warmth and affection.", "accepted": ["radiant","luminous","beaming","effulgent","dazzling","resplendent"], "category": "Appearance", "word": "radiant", "definition": "sending out light; clearly very happy"},
    {"sentence": "The philosopher's argument was surprisingly ______ for such a complex topic.", "accepted": ["lucid","clear","coherent","pellucid","perspicuous","transparent"], "category": "Clarity", "word": "lucid", "definition": "expressed clearly; easy to understand"},
    {"sentence": "He spoke in such a ______ tone that the children fell asleep.", "accepted": ["soporific","monotonous","dull","lethargic","torpid","drowsy"], "category": "Effect", "word": "soporific", "definition": "tending to induce sleep"},
    {"sentence": "The new policy was ______, affecting every department in the organization.", "accepted": ["pervasive","ubiquitous","omnipresent","widespread","sweeping","comprehensive"], "category": "Scope", "word": "pervasive", "definition": "spreading widely throughout an area or group"},
    {"sentence": "The scientist's discovery was truly ______, changing the field forever.", "accepted": ["groundbreaking","revolutionary","pioneering","seminal","unprecedented","transformative"], "category": "Impact", "word": "groundbreaking", "definition": "innovative; introducing something new"},
]

CONTEXT_CLASH_QUESTIONS = [
    {"sentence": "He was a <b>bright</b> student.", "word": "bright", "correct_index": 1, "options": ["Shining with light", "Highly intelligent", "Full of happiness", "Very colorful"], "funny_sentences": {"0": "He glowed so intensely the teacher needed sunglasses.", "2": "He danced into class doing a little jig.", "3": "He showed up wearing a rainbow coat."}, "definition": "intelligent and quick to learn"},
    {"sentence": "She gave a <b>sharp</b> reply to the question.", "word": "sharp", "correct_index": 0, "options": ["Quick and cutting", "Visually pointed", "Loud and harsh", "Technically advanced"], "funny_sentences": {"1": "Her words literally poked people with a pointy end.", "2": "She yelled so loud windows cracked.", "3": "She plugged herself into a laptop."}, "definition": "quick and forceful in expression"},
    {"sentence": "The president made a <b>grave</b> announcement.", "word": "grave", "correct_index": 0, "options": ["Serious and solemn", "Related to burial", "Deeply musical", "Very dark visually"], "funny_sentences": {"1": "He announced it while standing in a cemetery.", "2": "He played a cello during the speech.", "3": "He turned off all the lights first."}, "definition": "giving cause for serious concern; serious in manner"},
    {"sentence": "The company adopted a <b>lean</b> approach to management.", "word": "lean", "correct_index": 1, "options": ["Tilting to one side", "Efficient with no waste", "Physically thin", "Hungry and starved"], "funny_sentences": {"0": "All the managers walked at a 45-degree angle.", "2": "They only hired very slender employees.", "3": "Board meetings replaced lunch with spreadsheets."}, "definition": "efficient; using minimal resources for maximum output"},
    {"sentence": "The criminal had a <b>dark</b> past.", "word": "dark", "correct_index": 2, "options": ["Poorly lit", "Having a black color", "Disturbing or evil", "Unknown and mysterious"], "funny_sentences": {"0": "His childhood home had very bad lighting.", "1": "He was born with naturally very dark hair.", "3": "Nobody knew anything about him at all, which was fine."}, "definition": "involving or suggesting evil or sadness"},
    {"sentence": "The new film has a very <b>raw</b> portrayal of poverty.", "word": "raw", "correct_index": 2, "options": ["Uncooked", "Cold and wet", "Unfiltered and honest", "Sore from friction"], "funny_sentences": {"0": "The film was literally about uncooked ingredients.", "1": "It rained throughout the entire movie.", "3": "Everyone in the film had a rash."}, "definition": "frank and realistic; not sanitized"},
]

GUESS_WORD_CHALLENGES = [
    {"word": "RESILIENT", "clue": "Describes someone who bounces back from adversity", "hints": ["Has 9 letters", "Think of rubber bouncing back", "Opposite of fragile"], "category": "Character", "definition": "able to withstand or recover quickly from difficulties"},
    {"word": "EPHEMERAL", "clue": "Something that lasts for only a very short time", "hints": ["Has 9 letters", "Like morning dew", "Opposite of permanent"], "category": "Time", "definition": "lasting for a very short time; transitory"},
    {"word": "MELLIFLUOUS", "clue": "Sweet-sounding, like honey flowing from a voice", "hints": ["Has 11 letters", "Relates to hearing", "Think of honey — mel in Latin"], "category": "Sound", "definition": "sweet or musical; pleasant to hear"},
    {"word": "LABYRINTHINE", "clue": "Confusingly complex, like an ancient Greek maze", "hints": ["Has 12 letters", "Think of Minotaur's home", "Relates to complexity"], "category": "Structure", "definition": "complicated and confusing in structure"},
    {"word": "SYCOPHANT", "clue": "A person who flatters the powerful for personal gain", "hints": ["Has 9 letters", "Think of a yes-man", "Related to excessive flattery"], "category": "Behavior", "definition": "a person who acts obsequiously toward important people"},
    {"word": "PERSPICACIOUS", "clue": "Having a ready insight; mentally sharp and perceptive", "hints": ["Has 13 letters", "Think of a sharp observer", "Relates to intelligence and perception"], "category": "Intelligence", "definition": "having a ready insight; shrewd and perceptive"},
    {"word": "ELOQUENT", "clue": "Fluent and persuasive in speaking or writing", "hints": ["Has 8 letters", "Think of great orators", "A lawyer might need to be this"], "category": "Communication", "definition": "fluent or persuasive in speaking or writing"},
    {"word": "TENACIOUS", "clue": "Holding firmly to a purpose; not giving up easily", "hints": ["Has 9 letters", "Think of a bulldog", "Similar to persistent"], "category": "Character", "definition": "holding fast; persistent in maintaining a position"},
]

WORD_MORPH_BASES = {
    "ACT": ["actor","action","active","activity","activate","inactive","reaction","proactive","enact","reenact","transact","actuate"],
    "CREATE": ["creator","creation","creative","creativity","recreate","procreate","creation","uncreative","creatively"],
    "FORM": ["formal","formation","reform","transform","inform","conform","deform","formula","formative","uniform","platform"],
    "MOVE": ["movement","remove","improve","mover","mobile","motion","motivate","promote","emotive","movable","immovable"],
    "KNOW": ["knowledge","known","unknown","knowing","knowledgeable","acknowledge","foreknow","knowingly"],
    "BUILD": ["builder","building","rebuild","built","outbuild","buildable","buildup"],
    "THINK": ["thinker","thinking","thought","thoughtful","rethink","overthink","unthinkable","thoughtfully"],
    "PLAY": ["player","playful","replay","display","playground","playwright","playmate","wordplay","gameplay","playfully"],
    "WORK": ["worker","workout","workload","teamwork","rework","overwork","framework","network","hardworking","workflow"],
    "LEAD": ["leader","leadership","leading","mislead","leaderboard","leaded","lead-up","overleads"],
}


# ── Model Loading ──────────────────────────────────────────────────────────────

def load_model():
    """Load T5-small once. Thread-safe singleton."""
    global _model, _tokenizer
    if _model is not None:
        return _model, _tokenizer
    with _model_lock:
        if _model is not None:
            return _model, _tokenizer
        try:
            from transformers import T5ForConditionalGeneration, T5Tokenizer
            logger.info(f"Loading {MODEL_NAME} from Hugging Face…")
            os.makedirs(MODEL_CACHE_DIR, exist_ok=True)
            _tokenizer = T5Tokenizer.from_pretrained(MODEL_NAME, cache_dir=MODEL_CACHE_DIR)
            _model = T5ForConditionalGeneration.from_pretrained(MODEL_NAME, cache_dir=MODEL_CACHE_DIR)
            _model.eval()
            logger.success(f"{MODEL_NAME} loaded successfully.")
        except Exception as e:
            logger.warning(f"T5 model load failed: {e}. Falling back to rule-based logic.")
            _model = None
            _tokenizer = None
    return _model, _tokenizer


def _cache_key(*args) -> str:
    return hashlib.md5("|".join(str(a) for a in args).encode()).hexdigest()


def _t5_generate(prompt: str, max_new_tokens: int = 64) -> str:
    """Run T5 inference. Returns empty string if model unavailable."""
    model, tokenizer = _model, _tokenizer
    if model is None or tokenizer is None:
        return ""
    try:
        import torch
        key = _cache_key("gen", prompt)
        if key in _result_cache:
            return _result_cache[key]
        inputs = tokenizer(prompt, return_tensors="pt", max_length=512, truncation=True)
        with torch.no_grad():
            outputs = model.generate(
                inputs["input_ids"],
                max_new_tokens=max_new_tokens,
                num_beams=2,
                early_stopping=True,
            )
        result = tokenizer.decode(outputs[0], skip_special_tokens=True).strip()
        _result_cache[key] = result
        return result
    except Exception as e:
        logger.debug(f"T5 inference error: {e}")
        return ""


# ── Public Game Functions ──────────────────────────────────────────────────────

def get_guess_word_challenge() -> dict:
    """Return a random hidden-word challenge."""
    challenge = random.choice(GUESS_WORD_CHALLENGES)
    # Optionally try T5 to generate a fresh clue
    t5_clue = _t5_generate(f"describe the word {challenge['word'].lower()} in one sentence:")
    if len(t5_clue) > 10:
        challenge = dict(challenge)
        challenge["clue"] = t5_clue.capitalize()
    return challenge


def validate_guess(word: str, guess: str) -> dict:
    """
    Validate a player's word guess.
    Uses T5 to assess semantic similarity; falls back to simple string matching.
    """
    word_up = word.upper()
    guess_up = guess.upper()
    if guess_up == word_up:
        return {"correct": True, "close": True, "hint": "Exact match!"}
    # Semantic closeness via T5
    prompt = f"Are '{word.lower()}' and '{guess.lower()}' synonyms or very similar in meaning? Answer yes or no:"
    t5_answer = _t5_generate(prompt, max_new_tokens=8).lower()
    is_close = "yes" in t5_answer
    # Fallback: check synonym maps
    if not is_close:
        syns = SYNONYM_MAP.get(word.lower(), [])
        is_close = guess.lower() in syns
    hint = ""
    if not is_close:
        # Generate a useful hint
        prompt2 = f"Give a one-sentence hint about the word '{word.lower()}' without saying the word:"
        hint = _t5_generate(prompt2, max_new_tokens=32) or f"Think about the letters in '{word}'"
    return {"correct": False, "close": is_close, "hint": hint}


def get_fill_blank_question() -> dict:
    """Return a random fill-in-the-blank question."""
    q = random.choice(FILL_BLANK_QUESTIONS)
    # Augment with T5 synonym expansion
    try:
        t5_syns = _t5_generate(f"synonyms of {q['word']}:", max_new_tokens=32)
        if t5_syns:
            t5_words = [w.strip().lower() for w in re.split(r"[,;]", t5_syns) if len(w.strip()) > 2]
            accepted = list(set(q["accepted"] + t5_words))
            return {**q, "accepted": accepted[:12]}
    except Exception:
        pass
    return q


def validate_fill_blank(sentence: str, answer: str, accepted: list[str]) -> dict:
    """Validate a fill-in-the-blank answer."""
    a_lower = answer.lower().strip()
    if a_lower in [x.lower() for x in accepted]:
        return {"valid": True, "explanation": f'"{answer}" fits the sentence perfectly.'}
    # T5 validation
    prompt = f"Does the word '{a_lower}' fit correctly in this sentence: '{sentence.replace('______', a_lower)}'? Answer yes or no:"
    t5_ans = _t5_generate(prompt, max_new_tokens=8).lower()
    if "yes" in t5_ans:
        return {"valid": True, "explanation": f'"{answer}" is a valid contextual fit.'}
    return {"valid": False, "explanation": f'"{answer}" does not fit well here. Try a word meaning one of: {", ".join(accepted[:3])}.'}


def validate_synonym(target_word: str, answer: str) -> dict:
    """Validate whether answer is a synonym of target_word."""
    a = answer.lower().strip()
    t = target_word.lower().strip()
    if a == t:
        return {"valid": False, "rarity": "common", "reason": "Same word, not a synonym."}
    # Check local map first
    known = SYNONYM_MAP.get(t, [])
    if a in known:
        idx = known.index(a)
        rarity = "rare" if idx >= 5 else "uncommon" if idx >= 3 else "common"
        return {"valid": True, "rarity": rarity, "reason": f'"{a}" is a valid synonym of "{t}".'}
    # T5 check
    prompt = f"Is '{a}' a synonym of '{t}'? Answer yes or no:"
    t5_ans = _t5_generate(prompt, max_new_tokens=8).lower()
    if "yes" in t5_ans:
        return {"valid": True, "rarity": "uncommon", "reason": f'"{a}" shares meaning with "{t}".'}
    return {"valid": False, "rarity": "common", "reason": f'"{a}" is not a close synonym of "{t}".'}


def validate_antonym(target_word: str, answer: str) -> dict:
    """Validate whether answer is an antonym of target_word."""
    a = answer.lower().strip()
    t = target_word.lower().strip()
    known = ANTONYM_MAP.get(t, [])
    if a in known:
        idx = known.index(a)
        rarity = "rare" if idx >= 4 else "uncommon" if idx >= 2 else "common"
        return {"valid": True, "rarity": rarity, "reason": f'"{a}" is an opposite of "{t}".'}
    # T5 check
    prompt = f"Is '{a}' an antonym or opposite of '{t}'? Answer yes or no:"
    t5_ans = _t5_generate(prompt, max_new_tokens=8).lower()
    if "yes" in t5_ans:
        return {"valid": True, "rarity": "uncommon", "reason": f'"{a}" is a valid opposite of "{t}".'}
    return {"valid": False, "rarity": "common", "reason": f'"{a}" is not an antonym of "{t}".'}


def validate_word_association(theme: str, word: str) -> dict:
    """Check if word is related to theme."""
    theme_words = THEME_WORDS.get(theme.upper(), [])
    w = word.lower().strip()
    if w in [x.lower() for x in theme_words]:
        return {"valid": True, "reason": f'"{word}" is clearly related to {theme}.'}
    # T5 check
    prompt = f"Is '{w}' related to the topic '{theme.lower()}'? Answer yes or no:"
    t5_ans = _t5_generate(prompt, max_new_tokens=8).lower()
    valid = "yes" in t5_ans
    return {
        "valid": valid,
        "reason": f'"{word}" {"is" if valid else "is not"} associated with {theme}.'
    }


def get_theme_for_name5() -> dict:
    """Pick a random theme for Name-5 game."""
    themes = list(THEME_WORDS.keys()) + ["TECHNOLOGY","MEDICINE","HISTORY","MYTHOLOGY","SCIENCE"]
    theme = random.choice(themes)
    return {"theme": theme}


def validate_name5_word(theme: str, word: str) -> dict:
    """Validate a word submitted in Name-5 challenge."""
    return validate_word_association(theme, word)


def get_context_clash_question() -> dict:
    """Return a random Context Clash question."""
    return random.choice(CONTEXT_CLASH_QUESTIONS)


def validate_word_morph(base_word: str, submitted: str) -> dict:
    """Check if submitted word is a morphological form of base_word."""
    b = base_word.upper()
    s = submitted.lower().strip()
    known_forms = [x.lower() for x in WORD_MORPH_BASES.get(b, [])]
    if s in known_forms:
        # Determine form type
        if s.startswith(b.lower()) or s.endswith(("er","or","ist")):
            form_type = "suffix"
        elif s.startswith(("re","pre","un","in","dis","over","under","pro")):
            form_type = "prefix"
        else:
            form_type = "compound"
        return {"valid": True, "form_type": form_type, "explanation": f'"{s}" is a valid word form of "{base_word}".'}
    # T5 check
    prompt = f"Is '{s}' a morphological form (prefix/suffix variation) of the word '{b.lower()}'? Answer yes or no:"
    t5_ans = _t5_generate(prompt, max_new_tokens=8).lower()
    if "yes" in t5_ans:
        return {"valid": True, "form_type": "derived", "explanation": f'"{s}" derives from "{base_word}".'}
    return {"valid": False, "form_type": "", "explanation": f'"{s}" does not appear to be a word form of "{base_word}".'}


def get_word_morph_base() -> dict:
    """Return a random base word for Word Morph."""
    base = random.choice(list(WORD_MORPH_BASES.keys()))
    return {"base": base.capitalize(), "hint_count": len(WORD_MORPH_BASES[base])}


def get_word_for_duel(mode: str) -> dict:
    """Return a random word suitable for synonym or antonym duel."""
    if mode == "synonym":
        word = random.choice(list(SYNONYM_MAP.keys()))
        return {"word": word.capitalize()}
    elif mode == "antonym":
        word = random.choice(list(ANTONYM_MAP.keys()))
        return {"word": word.capitalize()}
    return {"word": "Happy"}


def get_race_prompt() -> dict:
    """Return a random word association prompt."""
    prompts = list(THEME_WORDS.keys()) + ["TECHNOLOGY", "HISTORY", "MYTHOLOGY", "FOOD", "SPORT", "NATURE", "EMOTION", "SCIENCE"]
    return {"prompt": random.choice(prompts)}


def grammar_check(text: str) -> dict:
    """Use T5 to perform grammar correction."""
    prompt = f"Fix grammar: {text}"
    corrected = _t5_generate(prompt, max_new_tokens=128)
    if not corrected or corrected == text:
        return {"original": text, "corrected": text, "changed": False}
    return {"original": text, "corrected": corrected, "changed": corrected.lower() != text.lower()}

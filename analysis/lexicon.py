"""Multilingual lexicons for reading YouTube health-video titles (English, Hindi/Hinglish, Telugu).

Used by title_rhetoric.py (cure-language index) and claim_genealogy.py (remedy -> condition pairs).
Patterns are case-insensitive regular expressions. Keep them conservative: a false "cure" flag on an
honest title is worse than a missed one. validate_rhetoric.py measures precision and recall against a
hand-labelled sample.
"""
import re

# ---------------------------------------------------------------- rhetoric tiers
# Each tier is one kind of promise. A title can carry several.
RHETORIC = {
    # Promises the disease will be gone: from the root, permanently, eliminated, reversed.
    'cure': r"""\bcure[sd]?\b|\bcuring\b|\breverse[sd]?\b|\breversal\b|\beliminat\w*|\berad\w*|permanent(ly)?|
        \bend\s+of\b|\bgone\s+(for(ever)?|in)\b|\bvanish|\bdisappear|forever|from\s+the\s+root|root\s+cause\s+cure|
        जड़\s*से|जड़\s*से|जड़\s*मूल|जड़-मूल|ख[़]?त्म|समाप्त|गायब|हमेशा\s*के\s*लिए|सदा\s*के\s*लिए|मिटा|नष्ट|
        रामबाण|ramban|(किया|करें|करे|करो)\s*ठीक|jad\s*se|khatam|root\s*out|root\s*se|\bhealed\b|हमेसा\s*के\s*लिए|दूर\s*हो\s*(जाएगा|जाएगी|जायेगा|जायेगी|जाएंगे|जाएँगे)|
        ठीक\s*(करें|करे|करो|करना|किया|किये|कर\s*(लिया|लें|दे|देगा|देगी|देंगे)|हो\s*(जाएगा|जाएगी|जाएंगे|जायेगा|जायेगी|गया|गई|गए)|होगा|होगी)|
        will\s+(go\s+away|disappear|be\s+cured)|kabhi\s*nahi|कभी\s*(नहीं|ना)\s*होगी|कभी\s*(नहीं|ना)\s*होगा|
        (remove|get\s+rid\s+of|no\s+more)\s+(your\s+)?(spectacles|glasses|specs)|चश्मा\s*(उतार|हट|छूट)|
        clean\w*\s+(your\s+)?arter\w*|(open|remove)\s+(heart\s+)?blockage|वाहिकाएं\s*साफ|नसें\s*साफ|ब्लॉकेज\s*(खोल|खत्म|हटा)|
        మాయం|అంతం|శాశ్వత|పూర్తిగా\s*తగ్గ|నయం|దూరం\s*చే""",
    # A deadline on the result: in 7 days, overnight, in one week.
    'deadline': r"""\bin\s+(just\s+)?(\d+|one|two|three|seven|a)\s+(day|days|night|nights|week|weeks|month|months|minute|minutes|hours?)\b|
        \bovernight\b|\bone\s+night\b|\binstant(ly)?\b|
        \d+\s*(दिन|दिनों|रात|हफ्ते|हफ़्ते|सप्ताह|मिनट|घंटे)\s*(में|मे)|रातों\s*रात|एक\s*(दिन|रात|हफ्ते|सप्ताह)\s*में|तुरंत|
        \d+\s*(రోజుల|రోజు|నిమిషాల)\s*లో|ఒక్క\s*రోజులో|ఒక్క\s*రాత్రిలో""",
    # Telling people to manage without medicine.
    'no_medicine': r"""without\s+(any\s+)?(medicine|medication|medicines|tablets?|drugs?|surgery|operation)|no\s+(more\s+)?(medicine|tablets|insulin)|
        stop\s+(taking\s+)?(medicine|tablets|insulin)|never\s+take\s+medicine|
        बिना\s*(दवा|दवाई|दवाइयों|दवाओं|ऑपरेशन|operation|medicine)|दवा(ई)?\s*(छोड़|बंद)|दवाई\s*की\s*जरूरत\s*नहीं|
        మందులు\s*లేకుండా|without\s+medication""",
    # One remedy for everything.
    'panacea': r"""every\s+disease|all\s+diseases|100\s+diseases|\d{2,3}\s+(diseases|rogo|रोग)|
        हर\s*(बीमारी|रोग)|सभी\s*(बीमारियों|रोगों|रोग)|सारे\s*रोग|\d{2,3}\s*(बीमारियों|बीमारी|रोगों|रोग)|सौ\s*रोग|अनेक\s*रोग|
        number\s*1\s*medicine|world'?s\s+(no\.?\s*1|number\s*1|best)\s+medicine|అన్ని\s*రోగాల""",
    # Curiosity bait and "secret / truth / doctors hide it".
    'clickbait': r"""\bsecret\b|\btruth\b|\bfraud\b|\bshocking\b|doctors?\s+(won'?t|don'?t)|they\s+don'?t\s+want|99\s*%|
        \bmiracle\b|\bmagic\w*|\bpower(ful)?\s+(drink|remedy)|
        रहस्य|सच्चाई|सच(?![\u0900-\u097F\u0C00-\u0C7F])|चमत्कार|जादू|99\s*%\s*लोग|कोई\s*नहीं\s*बताएगा|डॉक्टर\s*नहीं\s*बताते|भूलकर\s*भी|
        రహస్యం|అద్భుత""",
}

# ---------------------------------------------------------------- conditions
# `dmra` marks conditions covered by India's Drugs and Magic Remedies (Objectionable Advertisements) Act, 1954:
# its Schedule (diabetes, heart disease, high or low BP, cancer and tumours, kidney/gall/bladder stones,
# Bright's disease, rheumatism, obesity, cataract/glaucoma/optical disorders, paralysis, epilepsy, sexual
# impotence, uterine and menstrual disorders) plus s.3(b)-(c) (sexual capacity, menstrual disorders).
# Not covered, so False: liver, piles, general skin, hair, cough/cold/asthma, thyroid (only goitre is listed),
# sleep/stress. Schedule as reproduced on Wikipedia; verify against the India Code text before legal use.
CONDITIONS = {
    'diabetes':    (r"diabet\w*|blood\s*sugar|sugar\s*(level|patient|control)|madhumeh|prameha|शुगर|मधुमेह|डायबिटी\w*|डाइबिटीज|ప్రమేహ|షుగర్|మధుమేహ|డయాబెటి", True),
    'bp':          (r"blood\s*pressure|\bb\.?p\.?\b|hypertension|बीपी|बी\.पी|ब्लड\s*प्रेशर|रक्तचाप|हाई\s*बीपी|రక్తపోటు|బీపీ", True),
    'thyroid':     (r"thyroid|थायरा?इड|थायरॉ?इड|థైరాయిడ్", False),
    'heart':       (r"\bheart\b|cardiac|blockage|arter\w*|हार्ट|हृदय|दिल(?![\u0900-\u097F\u0C00-\u0C7F])|ब्लॉकेज|ब्लोकेज|గుండె", True),
    'cancer':      (r"cancer|tumou?r|कैंसर|कॅन्सर|ट्यूमर|గడ్డ|క్యాన్సర్", True),
    'kidney':      (r"kidney|creatinine|किडनी|गुर्दे|క్రియాటినిన్|కిడ్నీ", True),
    'stones':      (r"\bstones?\b|पथरी|రాళ్ల|రాళ్లు", True),
    'liver':       (r"liver|hepat\w*|jaundice|पीलिया|लिवर|लीवर|యకృత్|లివర్|కామెర్ల", False),
    'cholesterol': (r"cholesterol|triglycer\w*|कोलेस्ट्र\w*|కొలెస్ట్రాల్", False),
    'joints':      (r"arthritis|joint|knee|uric\s*acid|gout|sciatica|back\s*pain|गठिया|जोड़ों|जोड़ों|घुटन|घुटने|यूरिक|साइटिका|कमर\s*दर्द|కీళ్ల|మోకాళ్ల|నడుము\s*నొప్పి", True),
    'weight':      (r"weight\s*(loss|gain)|obesity|belly\s*fat|fat\s*loss|मोटापा|वजन|वज़न|चर्बी|బరువు|ఊబకాయం", True),
    'constipation':(r"constipat\w*|कब्ज|मलबद्ध|మలబద్ధక", False),
    'acidity':     (r"acidity|acid\s*reflux|gerd|heartburn|gas\b|bloat\w*|एसिडिटी|गैस|अम्लपित्त|పిత్తం|గ్యాస్|ఎసిడిటీ", False),
    'piles':       (r"piles|haemorrhoid|hemorrhoid|fissure|fistula|बवासीर|भगंदर|మొలల", False),
    'skin':        (r"\bskin\b|pimple|acne|eczema|psoria\w*|fungal|itch\w*|ringworm|vitiligo|leucoderma|मुंहासे|दाग|सोरायसिस|दाद|खुजली|सफेद\s*दाग|చర్మ|మొటిమల", False),
    'hair':        (r"\bhair\b|bald\w*|dandruff|alopecia|बाल|गंजापन|रूसी|జుట్టు", False),
    'eyes':        (r"\beyes?\b|eyesight|glasses|vision|आंख|आँख|चश्मा|నేత్ర|కంటి|కళ్ల", True),
    'pcos':        (r"pcod|pcos|period|menstru\w*|leucorrh\w*|white\s*discharge|पीरियड|मासिक|ल्यूकोरिया|पीसीओडी|నెలసరి", True),
    'respiratory': (r"asthma|cough|cold\b|sinus\w*|bronch\w*|allerg\w*|अस्थमा|दमा|खांसी|खाँसी|जुकाम|ज़ुकाम|साइनस|नजला|ఆస్తమా|దగ్గు|జలుబు", False),
    'sexual':      (r"sexual|libido|stamina|sperm|infertil\w*|erectile|night\s*fall|मर्दाना|शीघ्रपतन|स्वप्नदोष|नपुंसक|बांझ|यौन|ताकत|శృంగార", True),
    'mental':      (r"stress|anxiety|depress\w*|insomnia|sleep|migraine|headache|memory|तनाव|चिंता|डिप्रेशन|नींद|माइग्रेन|सिरदर्द|याददाश्त|నిద్ర|తలనొప్పి|మైగ్రె", False),
    'immunity':    (r"immun\w*|इम्युनिटी|रोग\s*प्रतिरोधक|ఇమ్యూనిటీ", False),
    'anaemia':     (r"anaemi\w*|anemi\w*|haemoglobin|hemoglobin|b12|खून\s*की\s*कमी|हीमोग्लोबिन|రక్తహీనత", False),
    'bones':       (r"\bbones?\b|calcium|osteopor\w*|हड्डि\w*|हड्डी|कैल्शियम|ఎముక", False),
    'paralysis':   (r"paralysis|stroke|epilep\w*|लकवा|मिर्गी|పక్షవాత", True),
}

# ---------------------------------------------------------------- remedies
REMEDIES = {
    'fenugreek':  r"fenugreek|methi|मेथी|మెంతు",
    'ajwain':     r"ajwain|carom|अजवाइन|अजवायन|వాము",
    'cumin':      r"\bcumin|jeera|जीरा|జీలకర్ర",
    'turmeric':   r"turmeric|haldi|curcumin|हल्दी|పసుపు",
    'ginger':     r"ginger|adrak|saunth|sonth|अदरक|सोंठ|అల్లం|శొంఠి",
    'garlic':     r"garlic|lahsun|लहसुन|वेल्लुल्लि|వెల్లుల్లి",
    'amla':       r"\bamla|gooseberry|आंवला|आँवला|ఉసిరి",
    'ashwagandha':r"ashwagandha|अश्वगंधा|అశ్వగంధ",
    'giloy':      r"giloy|guduchi|गिलोय|తిప్పతీగ",
    'tulsi':      r"tulsi|holy\s*basil|तुलसी|తులసి",
    'neem':       r"\bneem|नीम|వేప",
    'triphala':   r"triphala|त्रिफला|త్రిఫల",
    'haritaki':   r"haritaki|harad|harad|हरड़|हरड|हरीतकी|కరక్కాయ",
    'arjuna':     r"arjun\w*|अर्जुन|అర్జున",
    'ghee':       r"\bghee|घी(?![\u0900-\u097F\u0C00-\u0C7F])|నెయ్యి",
    'honey':      r"\bhoney|shahad|शहद|తేనె",
    'lemon':      r"lemon|nimbu|नींबू|निम्बू|నిమ్మ",
    'aloe':       r"aloe|एलोवेरा|घृतकुमारी|కలబంద",
    'shilajit':   r"shilajit|शिलाजीत|శిలాజిత్",
    'moringa':    r"moringa|drumstick|सहजन|मोरिंगा|మునగ",
    'bitter_gourd': r"bitter\s*gourd|karela|करेला|కాకర",
    'jamun':      r"jamun|जामुन|నేరేడు",
    'cinnamon':   r"cinnamon|dalchini|दालचीनी|దాల్చిన",
    'clove':      r"\bclove|laung|लौंग|లవంగ",
    'black_pepper': r"black\s*pepper|kali\s*mirch|काली\s*मिर्च|మిరియాల",
    'fennel':     r"fennel|saunf|सौंफ|సోంపు",
    'kalonji':    r"kalonji|nigella|black\s*seed|कलौंजी|కలోంజి",
    'isabgol':    r"isabgol|psyllium|ईसबगोल|इसबगोल",
    'licorice':   r"licorice|liquorice|mulethi|मुलेठी|యష్టిమధు",
    'castor':     r"castor|arandi|अरंडी|एरंड|ఆముదం",
    'coconut':    r"coconut|nariyal|नारियल|కొబ్బరి",
    'buttermilk': r"buttermilk|chhach|chaas|छाछ|मट्ठा|takra|మజ్జిగ",
    'milk':       r"\bmilk\b|doodh|दूध|పాలు",
    'curd':       r"\bcurd|yog(h)?urt|dahi|दही|పెరుగు",
    'jaggery':    r"jaggery|gud\b|गुड़|गुड(?![\u0900-\u097F\u0C00-\u0C7F])|బెల్లం",
    'dates':      r"\bdates\b|khajur|खजूर|ఖర్జూర",
    'raisins':    r"raisin|kishmish|munakka|किशमिश|मुनक्का|ఎండుద్రాక్ష",
    'almonds':    r"almond|badam|बादाम|బాదం",
    'flaxseed':   r"flax\w*|alsi|अलसी|అవిసె",
    'millets':    r"millet|ragi|bajra|jowar|मिलेट|रागी|बाजरा|ज्वार|సిరిధాన్య|రాగి|కొర్ర",
    'barley':     r"barley|\bjau\b|जौ(?![\u0900-\u097F\u0C00-\u0C7F])|బార్లీ",
    'chuna':      r"\bchuna|edible\s*lime|चूना|సున్నం",
    'gomutra':    r"gomutra|cow\s*urine|गोमूत्र|गौमूत्र",
    'sarpagandha':r"sarpagandha|सर्पगंधा|సర్పగంధ",
    'punarnava':  r"punarnava|पुनर्नवा|పునర్నవ",
    'gokshura':   r"gokshur\w*|gokhru|गोखरू|గోక్షుర",
    'brahmi':     r"brahmi|bacopa|ब्राह्मी|బ్రాహ్మి",
    'shatavari':  r"shatavari|शतावरी|శతావరి",
    'chyawanprash': r"chyawanprash|chyavanprash|च्यवनप्राश",
    'safed_musli':r"safed\s*musli|सफेद\s*मूसली",
    'bryophyllum':r"bryophyllum|patharchatta|pattharchatta|पत्थरचट्टा|पत्थर\s*चट्टा",
    'coriander':  r"coriander|dhaniya|धनिया|ధనియా|కొత్తిమీర",
    'hing':       r"\bhing|asafoetida|हींग|ఇంగువ",
    'sesame':     r"sesame|\btil\b|तिल(?![\u0900-\u097F\u0C00-\u0C7F])|నువ్వు",
    'mustard_oil':r"mustard\s*oil|sarson|सरसों|ఆవనూనె",
    'bel':        r"\bbel\b|bael|बेल(?![\u0900-\u097F\u0C00-\u0C7F])|బిల్వ",
    'pomegranate':r"pomegranate|anar|अनार|దానిమ్మ",
    'papaya':     r"papaya|पपीता|బొప్పాయి",
    'banana':     r"banana|kela|केला|केले|అరటి",
    'saffron':    r"saffron|kesar|केसर|కుంకుమపువ్వ",
    'cardamom':   r"cardamom|elaichi|इलायची|యాలక",
    'makhana':    r"makhana|fox\s*nut|मखाना",
    'onion':      r"\bonion|pyaj|pyaaz|प्याज|ఉల్లి",
    'guava':      r"guava|amrud|अमरूद|జామ",
    'cucumber':   r"cucumber|kheera|खीरा|కీర",
    'peepal':     r"peepal|pipal|पीपल",
    'vitamin_e':  r"vitamin\s*e\b",
}

FLAGS = re.I | re.X
RHETORIC_RE = {k: re.compile(v, FLAGS) for k, v in RHETORIC.items()}
CONDITION_RE = {k: re.compile(v[0], re.I) for k, v in CONDITIONS.items()}
DMRA = {k for k, v in CONDITIONS.items() if v[1]}
REMEDY_RE = {k: re.compile(v, re.I) for k, v in REMEDIES.items()}


def rhetoric(title):
    return {k for k, rx in RHETORIC_RE.items() if rx.search(title)}


def conditions(title):
    return {k for k, rx in CONDITION_RE.items() if rx.search(title)}


def remedies(title):
    return {k for k, rx in REMEDY_RE.items() if rx.search(title)}


def clean_title(title):
    """Drop hashtags and channel-name boilerplate so they don't trigger matches."""
    t = re.sub(r'[\u200b-\u200d\ufeff]', '', title)
    return re.sub(r'#\S+', ' ', t)

# dsh-rfq-compare

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · शून्य रनटाइम निर्भरताएँ, पूर्णांक-सेंट गणना, कोई नेटवर्क कॉल नहीं
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **2,888** (2026-11-02 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-11-02:2026-12-21/dsh-rfq-compare); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

![dsh-rfq-compare tool result card screenshot](docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png)

## अवलोकन

`dsh-rfq-compare` DeepSeek Harness के लिए एक स्थानीय आपूर्तिकर्ता RFQ तुलना प्लगइन है। यह कई विक्रेताओं के CSV या JSON कोटेशन ग्रहण करता है, कीमतों को CNY पूर्णांक सेंट में परिवर्तित करता है, प्रत्येक सामग्री के लिए मूल्य अंतर और लीड-टाइम सीमा के साथ सबसे कम और दूसरी सबसे कम बोलियों को रैंक करता है, लागत से कम, बजट से अधिक और समाप्त हो चुके कोटेशन को स्वतः हटाए बिना फ़्लैग करता है, और SHA-256 चेकसम के साथ तुलना CSV एक्सपोर्ट करता है।

## त्वरित शुरुआत

1. प्लगइन इंस्टॉल करें:

```sh
dsh plugin --profile web add dsh-rfq-compare
```

2. न्यूनतम कॉन्फ़िगरेशन (`cordis.patch.yml`, किसी प्लगइन-स्तरीय कुंजी की आवश्यकता नहीं):

```yaml
- insert:
    - id: dsh-rfq-compare
      name: dsh-rfq-compare
```

3. बंडल किए गए नमूने के साथ सत्यापित करें:

```sh
node samples/quickstart/run.mjs --check
```

`dsh plugin --profile web remove dsh-rfq-compare` से अनइंस्टॉल करें।

## मुख्य क्षमताएँ

- **प्रति-सामग्री बोली रैंकिंग**: `rfq_compare` कोटेशन को CNY-समतुल्य इकाई मूल्य के अनुसार क्रमबद्ध करता है (सबसे छोटा लीड टाइम टाई तोड़ता है) और सबसे कम, दूसरी सबसे कम, अंतर (सेंट और बेसिस पॉइंट), लीड-टाइम सीमाएँ, आपूर्तिकर्ता संख्या और `rank` रिपोर्ट करता है।
- **पूर्णांक-सेंट गणित और ओवरराइड करने योग्य FX**: सभी कीमतों की गणना पूर्णांक सेंट में करता है (`unit_price_cents` या 2-दशमलव `unit_price` स्वीकार करता है); प्लेसहोल्डर दरें (`CNY 1.00 / USD 7.20 / EUR 7.80`) शामिल हैं जिन्हें `fx_rates` से ओवरराइड किया जा सकता है।
- **तीन गैर-विनाशकारी विसंगति फ़्लैग**: उपयोगकर्ता द्वारा दिए गए `cost_lines`, `budgets` और `as_of` (डिफ़ॉल्ट आज UTC) के विरुद्ध `below_cost`, `over_budget` और `expired` कोटेशन को फ़्लैग करता है, जबकि मानव समीक्षा के लिए सभी कोटेशन रैंक में रखता है।
- **सत्यापनीय CSV एक्सपोर्ट**: `rfq_export` प्रत्येक सामग्री के लिए एक पंक्ति RFC 4180 CSV में (Excel फ़ॉर्मूला निष्क्रियकरण के साथ) `$DSH_HOME/dsh-rfq-compare/exports/` पर लिखता है और पथ, `sha256`, पंक्ति संख्या और बाइट्स लौटाता है।

## यह कैसे काम करता है

![dsh-rfq-compare workflow diagram](docs/assets/dsh-rfq-compare-flow-v5-light.svg)

CSV या JSON कोटेशन को `rfq_ingest` द्वारा सत्यापित करके प्रोसेस मेमोरी में संग्रहीत किया जाता है (डुप्लिकेट `supplier + material` जोड़ियों को बदलते हुए और `Q001`… असाइन करते हुए); `rfq_compare` राशियों को CNY सेंट में बदलता है और प्रति-सामग्री रैंकिंग तथा विसंगति मैट्रिक्स बनाता है; `rfq_export` `safeExportPath` के माध्यम से तुलना तालिका सहेजता है।

![dsh-rfq-compare quickstart terminal output](docs/assets/quickstart.png)

## कमांड, टूल और UI

यह केवल होस्ट-साइड टूल प्लगइन है जिसमें कोई स्लैश कमांड, वेब रूट या क्लाइंट UI स्लॉट नहीं है। यह 3 टूल पंजीकृत करता है:

| टूल | जोखिम स्तर | विवरण |
|---|---|---|
| `rfq_ingest` | R0 केवल-पठन | CSV या JSON कोटेशन मेमोरी में ग्रहण करता है, फ़ील्ड सत्यापित करता है और `quote_id` असाइन करता है |
| `rfq_compare` | R0 केवल-पठन | अंतर, लीड टाइम और विसंगति फ़्लैग के साथ प्रति सामग्री कोटेशन की तुलना करता है |
| `rfq_export` | R1 स्थानीय लेखन | `sha256` के साथ `$DSH_HOME/dsh-rfq-compare/exports/` में प्रति-सामग्री तुलना CSV एक्सपोर्ट करता है |

पूर्ण टूल तर्क, CSV हेडर और त्रुटि कोड के लिए [docs/configuration.md](docs/configuration.md) देखें।

## कॉन्फ़िगरेशन

किसी Schemastery कॉन्फ़िगरेशन कुंजी की आवश्यकता नहीं है। प्रत्येक टूल कॉल में `as_of`, `cost_lines`, `budgets`, `fx_rates` और `filename` पास करें, और परीक्षणों में एक्सपोर्ट रूट ओवरराइड करने के लिए `DSH_RFQ_COMPARE_HOME` का उपयोग करें। विवरण के लिए [docs/configuration.md](docs/configuration.md) देखें।

## सुरक्षा सीमाएँ, अनुमतियाँ और ज्ञात सीमाएँ

- **ऑफ़लाइन और शून्य निर्भरताएँ**: शून्य रनटाइम निर्भरताएँ, कोई लाइव FX फ़ेच नहीं, कोई LLM कॉल नहीं और कोई अपलोड नहीं। स्रोत कोटेशन फ़ाइलें केवल-पठन रहती हैं; बाहर निकलने पर इन-मेमोरी कोटेशन साफ़ हो जाते हैं; केवल `rfq_export` `exports/` में लिखता है।
- **वाणिज्यिक दायरा**: केवल कोटेशन मूल्य की तुलना करता है — भाड़ा, शुल्क, कर, भुगतान शर्तें, MOQ, स्तरीय मूल्य निर्धारण और माप-इकाई रूपांतरण शामिल नहीं हैं।
- **मानव समीक्षा आवश्यक**: अंतर्निहित FX दरें स्थिर प्लेसहोल्डर हैं; वास्तविक खरीद समीक्षा के लिए स्पष्ट रूप से लाइव `fx_rates`, `cost_lines` और `budgets` प्रदान करें।

## संगतता

| आयाम | आवश्यकता |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `>=24.9.0 <25 || >=26.13.1` |
| रनटाइम निर्भरताएँ | कोई नहीं (शून्य रनटाइम निर्भरताएँ) |
| प्लेटफ़ॉर्म | DSH चलाने वाला कोई भी परिवेश (शुद्ध ESM) |

## एक्सटेंशन और उन्नत उपयोग

- **पुनरुत्पादनीय ऐतिहासिक तुलनाएँ**: `rfq_compare` और `rfq_export` दोनों को `fx_rates` (जैसे `{ "USD": 7.25, "EUR": 7.85 }`) और `as_of` (जैसे `"2026-11-02"`) पास करें।
- **खरीद पाइपलाइन**: कोटेशन तुलना से लेकर इनवॉइस मिलान तक कवर करने के लिए AP थ्री-वे मैचिंग और स्प्रेडशीट इन्जेस्ट प्लगइन के साथ जोड़ें।

## अक्सर पूछे जाने वाले प्रश्न

**क्या `as_of` पर समाप्त होने वाला कोटेशन समाप्त माना जाता है?**  
नहीं। समाप्ति `valid_until < as_of` की जाँच करती है, इसलिए `as_of` पर वैध कोटेशन सक्रिय रहते हैं।

**क्या विनिमय दरें लाइव फ़ेच की जाती हैं?**  
नहीं। अंतर्निहित दरें (`CNY 1.00 / USD 7.20 / EUR 7.80`) निश्चित ऑफ़लाइन प्लेसहोल्डर हैं; वर्तमान दरों के लिए `fx_rates` पास करें।

**यदि मैं उसी आपूर्तिकर्ता और सामग्री के लिए एक और कोटेशन इन्जेस्ट करूँ तो क्या होगा?**  
`rfq_ingest` डुप्लिकेट बनाने के बजाय उस `supplier + material` जोड़ी की पिछली प्रविष्टि को बदल देता है।

## इकोसिस्टम और इंटरऑपरेबिलिटी

- `rfq_*` टूल नेमस्पेस का उपयोग करता है और [dsh-ap-three-way](https://github.com/PerryLink/dsh-ap-three-way) तथा [dsh-table-ingest](https://github.com/PerryLink/dsh-table-ingest) के साथ काम करता है।
- सभी 99 PerryLink DSH प्लगइन के पूर्ण कैटलॉग के लिए [docs/family.md](docs/family.md) देखें।

## विकास और लाइसेंस

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` `lint`, `typecheck`, `test` और `gate` चलाता है। [Apache License 2.0](LICENSE) के तहत लाइसेंस प्राप्त (`NOTICE` और `THIRD-PARTY-NOTICES` भी देखें)। सामुदायिक प्लगइन, DeepSeek से संबद्ध नहीं।

<!-- automd:footer -->
<!-- /automd:footer -->

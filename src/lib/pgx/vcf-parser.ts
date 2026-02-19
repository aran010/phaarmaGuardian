/**
 * VCF Parser Module
 * Extracts pharmacogenomic variants from VCF files.
 * Targets 6 key genes: CYP2D6, CYP2C19, CYP2C9, SLCO1B1, TPMT, DPYD
 */

export const TARGET_GENES = new Set(["CYP2D6", "CYP2C19", "CYP2C9", "SLCO1B1", "TPMT", "DPYD"]);

// rsID → Gene/Star allele lookup table
const RSID_LOOKUP: Record<string, { gene: string, star: string }> = {
    // CYP2D6 variants
    "rs3892097": { gene: "CYP2D6", star: "*4" },    // CYP2D6*4 — splicing defect
    "rs1065852": { gene: "CYP2D6", star: "*4" },    // CYP2D6*4 — 100C>T
    "rs5030655": { gene: "CYP2D6", star: "*6" },    // CYP2D6*6 — frameshift
    "rs16947": { gene: "CYP2D6", star: "*2" },    // CYP2D6*2 — R296C
    "rs1135840": { gene: "CYP2D6", star: "*2" },    // CYP2D6*2 — S486T
    "rs28371706": { gene: "CYP2D6", star: "*17" },   // CYP2D6*17
    "rs28371725": { gene: "CYP2D6", star: "*41" },   // CYP2D6*41 — reduced function
    "rs35742686": { gene: "CYP2D6", star: "*3" },    // CYP2D6*3 — frameshift
    "rs5030867": { gene: "CYP2D6", star: "*7" },    // CYP2D6*7
    "rs5030865": { gene: "CYP2D6", star: "*8" },    // CYP2D6*8
    "rs1080985": { gene: "CYP2D6", star: "*2" },    // CYP2D6*2 upstream variant
    "rs28371703": { gene: "CYP2D6", star: "*15" },   // CYP2D6*15
    "rs769258": { gene: "CYP2D6", star: "*5" },    // CYP2D6*5

    // CYP2C19 variants
    "rs4244285": { gene: "CYP2C19", star: "*2" },    // CYP2C19*2 — splicing defect
    "rs4986893": { gene: "CYP2C19", star: "*3" },    // CYP2C19*3 — premature stop
    "rs12248560": { gene: "CYP2C19", star: "*17" },   // CYP2C19*17 — ultra-rapid
    "rs28399504": { gene: "CYP2C19", star: "*4" },    // CYP2C19*4
    "rs56337013": { gene: "CYP2C19", star: "*5" },    // CYP2C19*5
    "rs72552267": { gene: "CYP2C19", star: "*6" },    // CYP2C19*6
    "rs72558186": { gene: "CYP2C19", star: "*7" },    // CYP2C19*7
    "rs41291556": { gene: "CYP2C19", star: "*8" },    // CYP2C19*8

    // CYP2C9 variants
    "rs1799853": { gene: "CYP2C9", star: "*2" },    // CYP2C9*2 — R144C
    "rs1057910": { gene: "CYP2C9", star: "*3" },    // CYP2C9*3 — I359L
    "rs28371686": { gene: "CYP2C9", star: "*5" },    // CYP2C9*5
    "rs9332131": { gene: "CYP2C9", star: "*6" },    // CYP2C9*6
    "rs28371685": { gene: "CYP2C9", star: "*11" },   // CYP2C9*11

    // SLCO1B1 variants
    "rs4149056": { gene: "SLCO1B1", star: "*5" },    // SLCO1B1*5 — V174A
    "rs2306283": { gene: "SLCO1B1", star: "*1b" },   // SLCO1B1*1b — N130D
    "rs4149015": { gene: "SLCO1B1", star: "*15" },   // SLCO1B1*15
    "rs11045819": { gene: "SLCO1B1", star: "*1b" },   // SLCO1B1 P155T

    // TPMT variants
    "rs1800462": { gene: "TPMT", star: "*2" },    // TPMT*2 — A80P
    "rs1800460": { gene: "TPMT", star: "*3A" },   // TPMT*3A — A154T
    "rs1142345": { gene: "TPMT", star: "*3A" },   // TPMT*3A — Y240C
    "rs1800584": { gene: "TPMT", star: "*3C" },   // TPMT*3C — Y240C only

    // DPYD variants
    "rs3918290": { gene: "DPYD", star: "*2A" },   // DPYD*2A — IVS14+1G>A (critical)
    "rs55886062": { gene: "DPYD", star: "*13" },   // DPYD*13 — I560S
    "rs67376798": { gene: "DPYD", star: "*HapB3" },// DPYD HapB3 — D949V
    "rs75017182": { gene: "DPYD", star: "*HapB3" },// DPYD HapB3 upstream
    "rs56038477": { gene: "DPYD", star: "*HapB3" },// DPYD HapB3 intronic
};

const POSITION_GENE_MAP: Array<{ chrom: string, start: number, end: number, gene: string }> = [
    { chrom: "chr22", start: 42522000, end: 42528000, gene: "CYP2D6" },
    { chrom: "22", start: 42522000, end: 42528000, gene: "CYP2D6" },
    { chrom: "chr22", start: 42126000, end: 42132000, gene: "CYP2D6" },
    { chrom: "22", start: 42126000, end: 42132000, gene: "CYP2D6" },

    { chrom: "chr10", start: 96520000, end: 96614000, gene: "CYP2C19" },
    { chrom: "10", start: 96520000, end: 96614000, gene: "CYP2C19" },
    { chrom: "chr10", start: 94762000, end: 94856000, gene: "CYP2C19" },
    { chrom: "10", start: 94762000, end: 94856000, gene: "CYP2C19" },

    { chrom: "chr10", start: 96698000, end: 96751000, gene: "CYP2C9" },
    { chrom: "10", start: 96698000, end: 96751000, gene: "CYP2C9" },
    { chrom: "chr10", start: 94938000, end: 94991000, gene: "CYP2C9" },
    { chrom: "10", start: 94938000, end: 94991000, gene: "CYP2C9" },

    { chrom: "chr12", start: 21283000, end: 21394000, gene: "SLCO1B1" },
    { chrom: "12", start: 21283000, end: 21394000, gene: "SLCO1B1" },

    { chrom: "chr6", start: 18128000, end: 18156000, gene: "TPMT" },
    { chrom: "6", start: 18128000, end: 18156000, gene: "TPMT" },

    { chrom: "chr1", start: 97543000, end: 97922000, gene: "DPYD" },
    { chrom: "1", start: 97543000, end: 97922000, gene: "DPYD" },
];

function parseInfoField(info: string): Record<string, string | boolean> {
    const result: Record<string, string | boolean> = {};
    if (info === "." || !info) return result;
    for (const item of info.split(";")) {
        if (item.includes("=")) {
            const [key, value] = item.split("=");
            result[key.trim()] = value.trim();
        } else {
            result[item.trim()] = true;
        }
    }
    return result;
}

function lookupByRsid(rsid: string) {
    return RSID_LOOKUP[rsid] || null;
}

function lookupByPosition(chrom: string, pos: number): string | null {
    for (const item of POSITION_GENE_MAP) {
        if (chrom === item.chrom && pos >= item.start && pos <= item.end) {
            return item.gene;
        }
    }
    return null;
}

export interface PGxVariant {
    rsid: string;
    gene: string;
    star: string;
    chrom: string;
    pos: number;
    ref: string;
    alt: string;
}

export interface VCFParseResult {
    variants: PGxVariant[];
    genesFound: string[];
    totalVariants: number;
    totalLinesProcessed: number;
    vcfVersion: string;
    parsingErrors: string[];
}

export function parseVCFContent(content: string): VCFParseResult {
    const variants: PGxVariant[] = [];
    const genesFound = new Set<string>();
    const parsingErrors: string[] = [];
    let totalLines = 0;
    let vcfVersion = "Unknown";

    const lines = content.trim().split("\n");

    for (let i = 0; i < lines.length; i++) {
        const lineNum = i + 1;
        const line = lines[i];

        if (line.startsWith("##fileformat=")) {
            vcfVersion = line.split("=")[1].trim();
            continue;
        }

        if (line.startsWith("#")) continue;

        const trimmedLine = line.trim();
        if (!trimmedLine) continue;

        totalLines++;
        const parts = trimmedLine.split("\t");
        if (parts.length < 5) {
            parsingErrors.push(`Line ${lineNum}: insufficient columns`);
            continue;
        }

        const chrom = parts[0];
        const posStr = parts[1];
        const rsid = parts[2] || ".";
        const ref = parts[3] || ".";
        const alt = parts[4] || ".";
        const info = parts[7] || "";

        const posInt = parseInt(posStr);
        if (isNaN(posInt)) {
            parsingErrors.push(`Line ${lineNum}: invalid position '${posStr}'`);
            continue;
        }

        const infoDict = parseInfoField(info);
        let gene: string | null = null;
        let star = "";
        let variantRsid = rsid;

        // Strategy 1: Custom INFO tags
        if (infoDict["GENE"]) {
            gene = (infoDict["GENE"] as string).toUpperCase();
            star = (infoDict["STAR"] as string) || "";
            variantRsid = (infoDict["RS"] as string) || rsid;
        }

        // Strategy 2: rsID lookup
        if (!gene && rsid !== "." && rsid.startsWith("rs")) {
            const lookup = lookupByRsid(rsid);
            if (lookup) {
                gene = lookup.gene;
                star = lookup.star;
                variantRsid = rsid;
            }
        }

        // Strategy 3: Position fallback
        if (!gene) {
            const posGene = lookupByPosition(chrom, posInt);
            if (posGene) {
                gene = posGene;
                variantRsid = rsid !== "." ? rsid : `pos_${chrom}_${posInt}`;
            }
        }

        if (gene && TARGET_GENES.has(gene)) {
            genesFound.add(gene);
            variants.push({
                rsid: variantRsid,
                gene,
                star,
                chrom,
                pos: posInt,
                ref,
                alt,
            });
        }
    }

    return {
        variants,
        genesFound: Array.from(genesFound).sort(),
        totalVariants: variants.length,
        totalLinesProcessed: totalLines,
        vcfVersion,
        parsingErrors,
    };
}

export function groupVariantsByGene(variants: PGxVariant[]): Record<string, PGxVariant[]> {
    const grouped: Record<string, PGxVariant[]> = {};
    for (const v of variants) {
        if (!grouped[v.gene]) {
            grouped[v.gene] = [];
        }
        grouped[v.gene].push(v);
    }
    return grouped;
}

export function inferDiplotype(geneVariants: PGxVariant[]): string | null {
    const stars: string[] = [];
    for (const v of geneVariants) {
        if (v.star && !stars.includes(v.star)) {
            stars.push(v.star);
        }
    }

    if (stars.length === 0) return null;
    if (stars.length === 1) {
        return geneVariants.length >= 2 ? `${stars[0]}/${stars[0]}` : `${stars[0]}/*1`;
    }
    return `${stars[0]}/${stars[1]}`;
}

// Fixed local preview snapshot. Sources are documented in the preview notes.
const journalEditions = [
  { name: "Nature", editions: [
    { volume: "659", issue: "8141", date: "2026-11-19", cover: "cover-journal-nature.webp", source: "https://www.nature.com/nature/volumes/659/issues/8141", articles: [
      {"doi": "10.1038/s41586-026-11268-y", "title": "Analogue simulation of massive relativistic quantum fields in 2 + 1 dimensions", "authors": ["Zhang Y", "Wang F", "Wong PHC", "Jenkins AC", "Jiang Y", "Konstantinou K", "Carlse G", "Dogra N", "Thywissen JH", "Eigen C", "Hadzibabic Z"]},
      {"doi": "10.1038/s41586-026-11251-7", "title": "A glucose-powered artificial neuroimmune axis for metabolic control", "authors": ["Xiu W", "Wang Q", "Wan L", "Liang Z", "Panganiban MR", "Li X", "He A", "Zhang Y", "Dong H", "Fu Y", "Wang L", "Liu Y"]},
    ] },
    { volume: "659", issue: "8140", date: "2026-11-12", articles: [
      {"doi": "10.1038/s41586-026-11282-0", "title": "Non-halogen aqueous electrolytes for four-electron iodine conversion", "authors": ["Chen R", "Dong H", "Dai Y", "Wang J", "Chen J", "Liu J", "Feng J", "Zhong Y", "Zong W", "Zhang W", "Yang H", "Cui Z", "He G"]},
    ] },
    { volume: "647", issue: "8091", date: "2025-11-27", articles: [
      {"doi": "10.1038/s41586-025-09790-6", "title": "Entanglement-enhanced nanoscale single-spin sensing", "authors": ["Zhou X", "Wang M", "Ye X", "Sun H", "Guo Y", "Han S", "Chai Z", "Ji W", "Xia K", "Shi F", "Wang Y", "Du J"]},
    ] },
  ] },
  { name: "Cell", editions: [
    { volume: "189", issue: "23", date: "2026-11-12", cover: "cover-journal-cell.webp", source: "https://bsky.app/profile/cp-cell.bsky.social/post/3n24v5vifqk23", articles: [
      {"doi": "10.1016/j.cell.2026.10.025", "title": "Conserved striatal mechanisms underlying ASD", "authors": ["Phillips RA 3rd", "Martinowich K"]},
      {"doi": "10.1016/j.cell.2026.10.021", "title": "Mapping primate brain aging across cell types, regions, and sexes", "authors": ["Zhou J", "Wang Y", "Li M", "Ma S"]},
    ] },
    { volume: "189", issue: "22", date: "2026-10-29", articles: [
      {"doi": "10.1016/j.cell.2026.09.018", "title": "Roads not taken: The mismatch between safety and regulation of plant breeding innovation", "authors": ["Jones JDG", "Gao C"]},
    ] },
    { volume: "188", issue: "24", date: "2025-11-26", articles: [
      {"doi": "10.1016/j.cell.2025.10.038", "title": "Nutrient competition predicts gut microbiome restructuring under drug perturbations", "authors": ["Shi H", "Newton DP", "Nguyen TH", "Estrela S", "Sanchez J", "Tu M", "Ho PY", "Zeng Q", "DeFelice BC", "Sonnenburg JL", "Huang KC"]},
    ] },
  ] },
  { name: "Science", editions: [
    { volume: "394", issue: "6826", date: "2026-11-19", cover: "cover-journal-science.webp", source: "https://intellicurious.com/2026/11/19/science-magazine-november-19-2026/", articles: [
      {"doi": "10.1126/science.aec3042", "title": "Quantum-classical separation in bounded-resource tasks arising from measurement contextuality", "authors": ["Google Quantum AI and Collaborators"]},
      {"doi": "10.1126/science.aeo2671", "title": "Ghost chemicals", "authors": ["Thaler P"]},
    ] },
    { volume: "394", issue: "6825", date: "2026-11-12", articles: [
      {"doi": "10.1126/science.aem4781", "title": "Tuning the immune ecosystem to treat cancer", "authors": ["Olson MR"]},
    ] },
    { volume: "390", issue: "6775", date: "2025-11-20", articles: [
      {"doi": "10.1126/science.aed9342", "title": "Time to laugh", "authors": ["Taillie LS"]},
    ] },
  ] },
  { name: "Nature Methods", editions: [
    { volume: "23", issue: "11", date: "2026-11", cover: "cover-journal-methods.webp", source: "https://www.nature.com/nmeth/volumes/23/issues/11", articles: [
      {"doi": "10.1038/s41592-026-03253-0", "title": "Nondisruptive 3D profiling of combinations of epigenetic marks in single cells", "authors": ["Chen Y", "Radda JSD", "Alderman MH 3rd", "Jin S", "Cheng Y", "Zhang Y", "Liu M", "Xiao AZ", "Wang S"]},
      {"doi": "10.1038/s41592-026-03266-9", "title": "Integrating sex as a biological variable into one's science", "authors": ["Marx V"]},
    ] },
  ] },
  { name: "Nature Physics", editions: [
    { volume: "22", issue: "11", date: "2026-11", cover: "cover-journal-physics.webp", source: "https://www.nature.com/nphys/volumes/22/issues/11", articles: [
      {"doi": "10.1038/s41567-026-03397-y", "title": "An information-theoretic proof of the Planckian bound for thermalization", "authors": ["Abiuso P", "Rolandi A", "Calsamiglia J", "Sekatski P", "Perarnau-Llobet M"]},
      {"doi": "10.1038/s41567-026-03431-z", "title": "Quantum many-body mixed phase space revealed by hybrid feedback control", "authors": ["Dong H", "Ren J", "Hallam A", "Wang H", "Cui Z", "Zou Y", "Wang J", "Li H", "Guo Q", "Wang Z", "Ying L", "Papić Z"]},
    ] },
  ] },
  { name: "Nature Biotechnology", editions: [
    { volume: "44", issue: "11", date: "2026-11", cover: "cover-journal-biotech.webp", source: "https://www.nature.com/nbt/volumes/44/issues/11", articles: [
      {"doi": "10.1038/s41587-026-03364-1", "title": "Cellular agriculture for sustainable and programmable foods", "authors": ["Gassler T", "Stout AJ", "Kaplan D", "Ledesma-Amaro R"]},
      {"doi": "10.1038/s41587-026-03373-0", "title": "Deployability of biotechnologies for environmentally resilient agriculture", "authors": ["Mishra S", "Lui LM", "Arkin AP"]},
    ] },
  ] },
  { name: "The Lancet", editions: [
    { volume: "408", issue: "10569", date: "2026-11-21", cover: "cover-journal-lancet.webp", source: "https://www.thelancet.com/issue/S0140-6736(26)X2044-X", articles: [] },
  ] },
  { name: "Nature Medicine", editions: [
    { volume: "32", issue: "11", date: "2026-11", cover: "cover-journal-medicine.webp", source: "https://www.nature.com/nm/volumes/32/issues/11", articles: [] },
  ] },
  { name: "Nature Materials", editions: [
    { volume: "25", issue: "11", date: "2026-11", cover: "cover-journal-materials.webp", source: "https://www.nature.com/nmat/volumes/25/issues/11", articles: [] },
  ] },
  { name: "Nature Chemistry", editions: [
    { volume: "18", issue: "11", date: "2026-11", cover: "cover-journal-chemistry.webp", source: "https://www.nature.com/nchem/volumes/18/issues/11", articles: [] },
  ] },
  { name: "Nature Climate Change", editions: [
    { volume: "16", issue: "11", date: "2026-11", cover: "cover-journal-climate.webp", source: "https://www.nature.com/nclimate/volumes/16/issues/11", articles: [] },
  ] },
  { name: "Nature Genetics", editions: [
    { volume: "58", issue: "11", date: "2026-11", cover: "cover-journal-genetics.webp", source: "https://www.nature.com/ng/volumes/58/issues/11", articles: [] },
  ] },
  { name: "Nature Energy", editions: [{ volume: "11", issue: "11", date: "2026-11", cover: "cover-journal-nenergy.webp", source: "https://www.nature.com/nenergy/volumes/11/issues/11", articles: [] }] },
  { name: "Nature Sustainability", editions: [{ volume: "9", issue: "11", date: "2026-11", cover: "cover-journal-nsustain.webp", source: "https://www.nature.com/nsustain/volumes/9/issues/11", articles: [] }] },
  { name: "Nature Nanotechnology", editions: [{ volume: "21", issue: "11", date: "2026-11", cover: "cover-journal-nnano.webp", source: "https://www.nature.com/nnano/volumes/21/issues/11", articles: [] }] },
  { name: "Nature Human Behaviour", editions: [{ volume: "10", issue: "11", date: "2026-11", cover: "cover-journal-nhumbeh.webp", source: "https://www.nature.com/nhumbeh/volumes/10/issues/11", articles: [] }] },
  { name: "Nature Biomedical Engineering", editions: [{ volume: "10", issue: "11", date: "2026-11", cover: "cover-journal-natbiomedeng.webp", source: "https://www.nature.com/natbiomedeng/volumes/10/issues/11", articles: [] }] },
  { name: "Nature Electronics", editions: [{ volume: "9", issue: "11", date: "2026-11", cover: "cover-journal-natelectron.webp", source: "https://www.nature.com/natelectron/volumes/9/issues/11", articles: [] }] },
  { name: "Nature Catalysis", editions: [{ volume: "9", issue: "11", date: "2026-11", cover: "cover-journal-natcatal.webp", source: "https://www.nature.com/natcatal/volumes/9/issues/11", articles: [] }] },
  { name: "Nature Astronomy", editions: [{ volume: "10", issue: "11", date: "2026-11", cover: "cover-journal-natastron.webp", source: "https://www.nature.com/natastron/volumes/10/issues/11", articles: [] }] },
  { name: "Nature Chemical Biology", editions: [{ volume: "22", issue: "11", date: "2026-11", cover: "cover-journal-nchembio.webp", source: "https://www.nature.com/nchembio/volumes/22/issues/11", articles: [] }] },
  { name: "Nature Geoscience", editions: [{ volume: "19", issue: "11", date: "2026-11", cover: "cover-journal-ngeo.webp", source: "https://www.nature.com/ngeo/volumes/19/issues/11", articles: [] }] },
  { name: "Nature Reviews Earth & Environment", editions: [{ volume: "7", issue: "11", date: "2026-11", cover: "cover-journal-natrevearthenviron.webp", source: "https://www.nature.com/natrevearthenviron/volumes/7/issues/11", articles: [] }] },
];

const palette = {
  sex: {Boys: "#4e79a7", Men: "#4e79a7", Girls: "#e15759", Women: "#e15759"},
  drugs: ["Amphetamine", "Lisdexamfetamine", "Methylphenidate"],
  drug: {Amphetamine: "#f28e2b", Lisdexamfetamine: "#b07aa1", Methylphenidate: "#76b7b2"},
  drugLabel: {Amphetamine: "Amphetamine (Adderall)", Lisdexamfetamine: "Lisdexamfetamine (Vyvanse)", Methylphenidate: "Methylphenidate (Ritalin)"},
  drugShort: {Amphetamine: "Adderall", Lisdexamfetamine: "Vyvanse", Methylphenidate: "Ritalin"},
  ddd: {Amphetamine: 15, Lisdexamfetamine: 30, Methylphenidate: 30},
  units: {
    doses: {label: "Daily doses", axis: "standard daily doses per 1,000 people, per day", short: "daily doses per 1,000 people", format: d3.format(".1f")},
    grams: {label: "Grams", axis: "grams per 100,000 people", short: "grams per 100K people", format: d3.format(",.0f")}
  },
  convert: (gramsPer100k, drug, unit) => unit === "doses" ? gramsPer100k * 10 / (palette.ddd[drug] * 365) : gramsPer100k
};

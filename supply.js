function supplyFigure(stimulants, palette) {
  const root = d3.create("div").style("font", "12px sans-serif").style("max-width", "928px");
  const state = {unit: "doses"};
  const events = [
    {date: 2020.21, when: "March 2020", label: "Telehealth prescribing allowed", row: 0, anchor: "end"},
    {date: 2022.78, when: "October 2022", label: "FDA declares Adderall shortage", row: 1, anchor: "end"},
    {date: 2023.66, when: "August 2023", label: "First generic Vyvanse approved", row: 0, anchor: "start"}
  ];
  const toggle = root.append("div").style("display", "flex").style("gap", "6px").style("align-items", "center").style("margin-bottom", "6px");
  toggle.append("span").style("color", "#555").text("Show as:");
  const buttons = toggle.selectAll("button")
    .data(Object.keys(palette.units))
    .join("button")
    .style("font", "12px sans-serif")
    .style("padding", "4px 10px")
    .style("border-radius", "4px")
    .style("border", "1px solid #555")
    .style("cursor", "pointer")
    .text(d => palette.units[d].label)
    .on("click", (event, d) => { state.unit = d; update(); });
  const chart = root.append("div");
  function update() {
    buttons.style("background", d => d === state.unit ? "#333" : "white").style("color", d => d === state.unit ? "white" : "#222");
    chart.selectAll("*").remove();
    chart.append(() => drugLineChart(drugSeries(stimulants, null, palette, state.unit), {palette, events, unit: state.unit}));
  }
  update();
  return root.node();
}

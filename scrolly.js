function scrolly(steps, {width = 560, height = 440, textWidth = 300, stateful = null} = {}) {
  const root = d3.create("div")
    .style("display", "flex")
    .style("gap", "28px")
    .style("align-items", "flex-start")
    .style("font", "12px sans-serif")
    .style("max-width", "928px");

  const textCol = root.append("div")
    .style("flex", `0 0 ${textWidth}px`)
    .style("max-width", `${textWidth}px`);

  const graphic = root.append("div")
    .style("flex", "1 1 0")
    .style("min-width", "0")
    .style("position", "sticky")
    .style("top", "max(16px, calc(50vh - 260px))");

  const svg = graphic.append("svg")
    .attr("viewBox", [0, 0, width, height])
    .style("width", "100%")
    .style("height", "auto");

  const tip = graphic.append("div")
    .style("position", "absolute")
    .style("pointer-events", "none")
    .style("background", "white")
    .style("border", "1px solid #999")
    .style("padding", "4px 6px")
    .style("white-space", "nowrap")
    .style("display", "none");

  const boxes = textCol.selectAll("div.step")
    .data(steps)
    .join("div")
    .attr("class", "step")
    .attr("data-step", (d, i) => i)
    .style("min-height", (d, i) => i === steps.length - 1 ? "60vh" : "75vh")
    .style("padding-top", (d, i) => i === 0 ? "8vh" : "0")
    .append("div")
    .style("padding", "14px 16px")
    .style("border", "1px solid #ddd")
    .style("border-radius", "6px")
    .style("background", "white")
    .style("font", "16px/1.5 sans-serif")
    .style("cursor", "pointer")
    .style("transition", "opacity 0.3s")
    .html(d => d.text)
    .on("click", (event, d) => go(steps.indexOf(d)));

  let current = -1;
  let layer = null;

  const shared = stateful ? stateful(svg.append("g"), {width, height, tip, svg}) : null;

  function go(i) {
    if (i === current) return;
    const prev = current;
    current = i;
    boxes.style("opacity", (d, j) => j === i ? 1 : 0.35);
    tip.style("display", "none");
    if (shared) return shared(i, prev);
    if (layer) layer.interrupt().transition().duration(250).style("opacity", 0).remove();
    layer = svg.append("g").style("opacity", 0);
    steps[i].draw(layer, {width, height, tip, svg});
    layer.transition().duration(450).style("opacity", 1);
  }

  const observer = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) go(+e.target.dataset.step);
  }, {rootMargin: "-45% 0px -45% 0px"});
  textCol.selectAll("div.step").each(function () { observer.observe(this); });

  go(0);
  return root.node();
}

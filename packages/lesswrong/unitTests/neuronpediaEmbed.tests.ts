import {
  createEstimakerEmbedHtml,
  createNeuronpediaEmbedHtml,
  createOwidEmbedHtml,
} from "../../../ckEditor/src/editorConfigs";

describe("Neuronpedia embed HTML", () => {
  it("keeps injected iframe attributes inside the src value", () => {
    const html = createNeuronpediaEmbedHtml(
      'neuronpedia.org/feature/example" onload="alert(1)?embed=true',
    );

    expect(html).toContain(
      'src="https://neuronpedia.org/feature/example&quot; onload=&quot;alert(1)?embed=true"',
    );
    expect(html).not.toContain(
      'src="https://neuronpedia.org/feature/example" onload=',
    );
  });
});

describe("OWID and Estimaker embed HTML", () => {
  it("keeps injected OWID attributes inside the src value", () => {
    const match = 'ourworldindata.org/grapher/abc" onload="alert(1)';

    const html = createOwidEmbedHtml(match, "abc");

    expect(html).toContain(
      'src="https://ourworldindata.org/grapher/abc&quot; onload=&quot;alert(1)"',
    );
    expect(html).not.toContain(
      'src="https://ourworldindata.org/grapher/abc" onload=',
    );
  });

  it("keeps injected Estimaker attributes inside the src value", () => {
    const match = 'estimaker.app/_/abc" onload="alert(1)';

    const html = createEstimakerEmbedHtml(match);

    expect(html).toContain(
      'src="https://estimaker.app/_/abc&quot; onload=&quot;alert(1)"',
    );
    expect(html).not.toContain(
      'src="https://estimaker.app/_/abc" onload=',
    );
  });
});

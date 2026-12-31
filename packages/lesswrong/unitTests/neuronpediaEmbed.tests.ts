import { createNeuronpediaEmbedHtml } from "../../../ckEditor/src/editorConfigs";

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

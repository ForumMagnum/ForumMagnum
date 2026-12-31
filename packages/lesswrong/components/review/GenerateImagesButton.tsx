import React, { useState } from 'react';
import { useMutation } from "@apollo/client/react";
import { gql } from '@/lib/generated/gql-codegen';
const GenerateImagesButton = ({
  postId,
  prompt,
  allowCustomPrompt = false,
  buttonText = "Generate Images",
  onComplete
}: {
  postId: string,
  prompt?: string,
  allowCustomPrompt?: boolean,
  buttonText?: string,
  onComplete?: () => void
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [customPrompt, setCustomPrompt] = useState("");

  const [generateCoverImages] = useMutation(gql(`
    mutation GenerateCoverImagesForPost($postId: String!, $prompt: String) {
      generateCoverImagesForPost(postId: $postId, prompt: $prompt) { 
        _id
      }
    }
  `));

  const handleGenerate = async () => {
    try {
      setIsGenerating(true);
      // If the user has entered a custom prompt, we want to append the default art prompt. 
      // If not, we want the generateCoverImages function to generate it's own prompts (which requires passing in an empty prompt)
      const submittedPrompt = customPrompt.trim() ? customPrompt : "";
      const finalPrompt = allowCustomPrompt ? submittedPrompt : prompt;
      await generateCoverImages({ 
        variables: { 
          postId,
          ...(finalPrompt && { prompt: finalPrompt })
        } 
      });
      onComplete?.();
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Error generating cover images:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-row items-center">
      <button 
        className="block cursor-pointer border-none bg-transparent px-0 py-2.5 type-body2 font-bold text-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
        onClick={handleGenerate}
        disabled={isGenerating}
      >
        Generate
      </button>
      {allowCustomPrompt && <input
        type="text"
        className="ml-2.5 bg-transparent p-1 type-body2"
        value={customPrompt}
        onChange={(e) => setCustomPrompt(e.target.value)}
        placeholder="Enter custom prompt..."
      />}
      {isGenerating && <span className="ml-2.5 text-grey-600 italic">Generating...</span>}
    </div>
  );
};

export default GenerateImagesButton;

// The form contract, its id and version, that one Registry profile binds.
import { commonDocumentContract } from "./common-document-contract.mjs";

export function projectFormContract(profile, registry) {
  if (profile.common_document) {
    return {
      contract_id: commonDocumentContract.contract_id,
      contract_version: commonDocumentContract.version,
    };
  }
  const sections = profile.sections;
  return {
    contract_id: sections?.tree ? sections.contract_id : profile.id,
    contract_version: sections?.tree
      ? sections.contract_version
      : (sections?.contract_version ?? registry.default_form_version),
  };
}

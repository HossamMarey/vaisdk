import { providerAdapters } from "@/common/services/provider-adapters.service";
import { createKeyCheckHandler } from "@/modules/ai-settings";

export const POST = createKeyCheckHandler({ adapters: providerAdapters });

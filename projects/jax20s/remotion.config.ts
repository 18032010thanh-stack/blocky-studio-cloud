// Defaults for a CPU-only box (Colab, GitHub runner): software GL, jpeg frames, one Chrome tab.
// Every flag can still be overridden on the command line.
import { Config } from "@remotion/cli/config";

Config.setEntryPoint("src/index.ts");
Config.setVideoImageFormat("jpeg");
Config.setConcurrency(Number(process.env.REMOTION_CONCURRENCY ?? 1));
Config.setChromiumOpenGlRenderer("swangle");
Config.setOverwriteOutput(true);
Config.setBrowserExecutable(process.env.REMOTION_BROWSER ?? undefined);

import { runWidgets } from "./run.util";

void runWidgets("").catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});

#!/usr/bin/env node
import { main } from "../lib/docs/document-index-parity.mjs";

process.exitCode = main(process.argv.slice(2));

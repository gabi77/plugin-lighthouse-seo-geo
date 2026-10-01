#!/usr/bin/env node
import {runCli} from '../scripts/cli.js';
process.exitCode = await runCli();

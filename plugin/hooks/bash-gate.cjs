#!/usr/bin/env node
'use strict';
const { handleBashGate } = require('./enforce.cjs');
const { run } = require('./lib.cjs');
run(handleBashGate);

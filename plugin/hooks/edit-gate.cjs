#!/usr/bin/env node
'use strict';
const { handleEditGate } = require('./enforce.cjs');
const { run } = require('./lib.cjs');
run(handleEditGate);

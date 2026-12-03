#!/usr/bin/env node
'use strict';
const { recordSkill } = require('./enforce.cjs');
const { run } = require('./lib.cjs');
run((input) => { recordSkill(input); return null; });

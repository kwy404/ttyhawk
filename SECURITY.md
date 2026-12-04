# Security policy

## Supported versions

Only the latest published version receives fixes.

## Reporting a vulnerability

Please do not open a public issue. Use GitHub's private vulnerability
reporting on https://github.com/kwy404/ttyhawk/security/advisories/new and
include a short description and a way to reproduce it. You will get an answer
within a week.

ttyhawk only reads environment variables, command line arguments and stream
properties. It never writes to the terminal, runs commands or touches the
network.

import { createServer } from "node:http";
import { simpleParser } from "mailparser";
import { SMTPServer } from "smtp-server";

// Fake mail server for tests: takes mail on port 3125 and lists it as JSON on port 3126.
const inbox: { to: string; subject: string; body: string; html: string }[] = [];

new SMTPServer({
  onAuth: (_auth, _session, done) => done(null, { user: "test" }),
  onData(stream, session, done) {
    simpleParser(stream).then(({ subject = "", text = "", html }) => {
      for (const { address } of session.envelope.rcptTo) inbox.push({ to: address, subject, body: text, html: html || "" });
      done();
    }, done);
  },
}).listen(3125, "127.0.0.1");

createServer((_request, response) => {
  response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(inbox));
}).listen(3126, "127.0.0.1");

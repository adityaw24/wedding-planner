import { createServer } from "node:http";
import { SMTPServer } from "smtp-server";

// Fake mail server for tests: takes mail on port 3125 and lists it as JSON on port 3126.
const inbox: { to: string; subject: string; body: string }[] = [];

new SMTPServer({
  onAuth: (_auth, _session, done) => done(null, { user: "test" }),
  onData(stream, session, done) {
    let raw = "";
    stream.on("data", (chunk) => { raw += chunk; });
    stream.on("end", () => {
      // Quoted-printable wraps long lines and escapes "=". Other encodings must be left alone.
      const quoted = /^content-transfer-encoding: quoted-printable/im.test(raw);
      const body = !quoted ? raw : raw.replace(/=\r\n/g, "").replace(/=([0-9A-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
      const subject = /^subject: (.*)$/im.exec(raw)?.[1]?.trim() ?? "";
      for (const { address } of session.envelope.rcptTo) inbox.push({ to: address, subject, body });
      done();
    });
  },
}).listen(3125, "127.0.0.1");

createServer((_request, response) => {
  response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(inbox));
}).listen(3126, "127.0.0.1");

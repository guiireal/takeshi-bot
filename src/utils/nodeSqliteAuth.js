import { DatabaseSync } from "node:sqlite";

/**
 * Adaptador do `node:sqlite` para o pedaço da API do `better-sqlite3` que
 * `useSqliteAuthState` chama. A Baileys 7.1.0 guarda a sessão nesse formato,
 * e o Node 26 já traz o SQLite: no Termux ninguém compila addon nativo.
 *
 * @param {string} dbPath
 */
export function openNodeSqlite(dbPath) {
  const db = new DatabaseSync(dbPath);

  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA synchronous = NORMAL");
  db.exec("PRAGMA busy_timeout = 5000");

  return {
    pragma(statement) {
      db.exec(`PRAGMA ${statement}`);
    },
    exec(sql) {
      db.exec(sql);
    },
    prepare(sql) {
      const statement = db.prepare(sql);

      return {
        get: (...args) => statement.get(...args),
        run: (...args) => statement.run(...args),
        iterate: (...args) =>
          typeof statement.iterate === "function"
            ? statement.iterate(...args)
            : statement.all(...args),
      };
    },
    transaction(work) {
      const run = (data) => {
        db.exec("BEGIN IMMEDIATE");

        try {
          work(data);
          db.exec("COMMIT");
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
      };

      run.immediate = run;
      return run;
    },
    close() {
      db.close();
    },
  };
}

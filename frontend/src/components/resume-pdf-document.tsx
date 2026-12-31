import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type {
  BuilderResumeData,
  BuilderTemplate,
  GeneratedEntry,
  GeneratedResumeContent,
} from "@/lib/resume-builder-service";

const themes: Record<
  BuilderTemplate,
  { accent: string; font: string; headerAlignment: "left" | "center" }
> = {
  classic: { accent: "#27364b", font: "Times-Roman", headerAlignment: "center" },
  modern: { accent: "#087e74", font: "Helvetica", headerAlignment: "left" },
  executive: { accent: "#695334", font: "Helvetica", headerAlignment: "left" },
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 42,
    paddingBottom: 44,
    paddingHorizontal: 48,
    fontSize: 9,
    color: "#24332f",
    lineHeight: 1.35,
  },
  header: { marginBottom: 14 },
  name: { fontSize: 22, fontWeight: 700, marginBottom: 5 },
  contact: { fontSize: 8, color: "#52645d", lineHeight: 1.5 },
  section: { marginTop: 11 },
  sectionTitle: {
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: 0.6,
    borderBottomWidth: 0.8,
    paddingBottom: 3,
    marginBottom: 5,
    textTransform: "uppercase",
  },
  entry: { marginTop: 4, marginBottom: 4 },
  entryTitle: { fontSize: 9, fontWeight: 700 },
  entryMeta: { fontSize: 8, color: "#586962", marginTop: 1 },
  body: { fontSize: 8.5, lineHeight: 1.4, marginTop: 2 },
  bullet: { fontSize: 8.5, lineHeight: 1.4, marginTop: 1 },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 48,
    right: 48,
    textAlign: "right",
    fontSize: 7,
    color: "#82918c",
  },
});

function entryBullets(
  generated: GeneratedEntry[] | undefined,
  id: string,
  fallback: string,
) {
  const generatedBullets = generated?.find((entry) => entry.id === id)?.bulletPoints;
  if (generatedBullets?.length) return generatedBullets;
  return fallback
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function Section({
  title,
  accent,
  children,
}: {
  title: string;
  accent: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={{ ...styles.sectionTitle, color: accent, borderBottomColor: accent }}>
        {title}
      </Text>
      {children}
    </View>
  );
}

export default function ResumePDFDocument({
  data,
  generatedContent,
  template,
}: {
  data: BuilderResumeData;
  generatedContent: GeneratedResumeContent | null;
  template: BuilderTemplate;
}) {
  const theme = themes[template];
  const contactLine = [
    data.personalDetails.email,
    data.personalDetails.phone,
    data.personalDetails.location,
    data.personalDetails.linkedinUrl,
    data.personalDetails.githubUrl,
    data.personalDetails.portfolioUrl,
  ]
    .filter(Boolean)
    .join("  |  ");
  const objective =
    generatedContent?.careerObjective || data.careerObjective.trim();

  return (
    <Document title={data.personalDetails.fullName || "Resume"} author={data.personalDetails.fullName}>
      <Page size="A4" style={{ ...styles.page, fontFamily: theme.font }}>
        <View style={{ ...styles.header, textAlign: theme.headerAlignment }}>
          {data.personalDetails.fullName && (
            <Text style={{ ...styles.name, color: theme.accent }}>
              {data.personalDetails.fullName}
            </Text>
          )}
          {contactLine && <Text style={styles.contact}>{contactLine}</Text>}
        </View>

        {objective && (
          <Section title="Career Objective" accent={theme.accent}>
            <Text style={styles.body}>{objective}</Text>
          </Section>
        )}

        {data.skills.length > 0 && (
          <Section title="Skills" accent={theme.accent}>
            <Text style={styles.body}>{data.skills.join("  |  ")}</Text>
          </Section>
        )}

        {data.workExperience.length > 0 && (
          <Section title="Work Experience" accent={theme.accent}>
            {data.workExperience.map((entry) => (
              <View key={entry.id} style={styles.entry}>
                <Text style={styles.entryTitle}>
                  {[entry.jobTitle, entry.companyName].filter(Boolean).join(" — ")}
                </Text>
                {(entry.startDate || entry.endDate) && (
                  <Text style={styles.entryMeta}>
                    {[entry.startDate, entry.endDate].filter(Boolean).join(" – ")}
                  </Text>
                )}
                {entryBullets(
                  generatedContent?.workExperience,
                  entry.id,
                  entry.description,
                ).map((bullet, index) => (
                  <Text key={`${entry.id}-${index}`} style={styles.bullet}>
                    - {bullet}
                  </Text>
                ))}
              </View>
            ))}
          </Section>
        )}

        {data.internships.length > 0 && (
          <Section title="Internships" accent={theme.accent}>
            {data.internships.map((entry) => (
              <View key={entry.id} style={styles.entry}>
                <Text style={styles.entryTitle}>
                  {[entry.jobTitle, entry.companyName].filter(Boolean).join(" — ")}
                </Text>
                {(entry.startDate || entry.endDate) && (
                  <Text style={styles.entryMeta}>
                    {[entry.startDate, entry.endDate].filter(Boolean).join(" – ")}
                  </Text>
                )}
                {entryBullets(
                  generatedContent?.internships,
                  entry.id,
                  entry.description,
                ).map((bullet, index) => (
                  <Text key={`${entry.id}-${index}`} style={styles.bullet}>
                    - {bullet}
                  </Text>
                ))}
              </View>
            ))}
          </Section>
        )}

        {data.projects.length > 0 && (
          <Section title="Projects" accent={theme.accent}>
            {data.projects.map((project) => (
              <View key={project.id} style={styles.entry}>
                <Text style={styles.entryTitle}>{project.title}</Text>
                {(project.technologies.length > 0 || project.link) && (
                  <Text style={styles.entryMeta}>
                    {[project.technologies.join(", "), project.link]
                      .filter(Boolean)
                      .join("  |  ")}
                  </Text>
                )}
                {entryBullets(
                  generatedContent?.projects,
                  project.id,
                  project.description,
                ).map((bullet, index) => (
                  <Text key={`${project.id}-${index}`} style={styles.bullet}>
                    - {bullet}
                  </Text>
                ))}
              </View>
            ))}
          </Section>
        )}

        {data.education.length > 0 && (
          <Section title="Education" accent={theme.accent}>
            {data.education.map((entry) => (
              <View key={entry.id} style={styles.entry}>
                <Text style={styles.entryTitle}>
                  {[entry.degree, entry.specialization].filter(Boolean).join(", ")}
                </Text>
                <Text style={styles.entryMeta}>
                  {[entry.institution, entry.graduationYear, entry.grade]
                    .filter(Boolean)
                    .join("  |  ")}
                </Text>
                {entry.details && <Text style={styles.body}>{entry.details}</Text>}
              </View>
            ))}
          </Section>
        )}

        {data.certifications.length > 0 && (
          <Section title="Certifications" accent={theme.accent}>
            {data.certifications.map((entry) => (
              <Text key={entry.id} style={styles.body}>
                {[entry.name, entry.organization, entry.issueDate]
                  .filter(Boolean)
                  .join("  |  ")}
              </Text>
            ))}
          </Section>
        )}

        {data.achievements.length > 0 && (
          <Section title="Achievements" accent={theme.accent}>
            {data.achievements.map((achievement, index) => (
              <Text key={`${index}-${achievement}`} style={styles.bullet}>
                - {achievement}
              </Text>
            ))}
          </Section>
        )}

        {data.languages.length > 0 && (
          <Section title="Languages" accent={theme.accent}>
            <Text style={styles.body}>{data.languages.join("  |  ")}</Text>
          </Section>
        )}

        <Text
          style={styles.footer}
          render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
          fixed
        />
      </Page>
    </Document>
  );
}

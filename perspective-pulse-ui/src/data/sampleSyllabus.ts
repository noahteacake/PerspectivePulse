export const SAMPLE_SYLLABUS_TEXT = `
PHIL 204: Modern Political & Moral Philosophy
Fall Semester Syllabus

Course Description:
This course examines foundational and contemporary debates in justice, liberty, and social contract theory.

Required Readings:
Week 1: Plato - The Republic (Books I-II)
Week 2: Thomas Hobbes - Leviathan (Part I)
Week 3: John Locke - Second Treatise of Government
Week 4: Jean-Jacques Rousseau - The Social Contract
Week 5: Mary Wollstonecraft - A Vindication of the Rights of Woman
Week 6: Karl Marx & Friedrich Engels - The Communist Manifesto
Week 7: John Stuart Mill - On Liberty
Week 8: W.E.B. Du Bois - The Souls of Black Folk
Week 9: Hannah Arendt - The Human Condition
Week 10: John Rawls - A Theory of Justice
Week 11: Robert Nozick - Anarchy, State, and Utopia
Week 12: Martha Nussbaum - Creating Capabilities
Week 13: Amartya Sen - Development as Freedom
Week 14: Bell Hooks - Feminist Theory: From Margin to Center
`;

export function createSampleSyllabusFile(): File {
    const blob = new Blob([SAMPLE_SYLLABUS_TEXT.trim()], { type: 'text/plain' });
    return new File([blob], 'PHIL204_Sample_Syllabus.txt', { type: 'text/plain' });
}

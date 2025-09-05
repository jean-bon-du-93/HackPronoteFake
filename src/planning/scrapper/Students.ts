export default class Students {
    public static getAllStudentsGroups() {
        return [
            Students.getAll1StYearStudents(),
            Students.getAll2NdYearStudents(),
            Students.getAll3RdYearStudents(),
        ].flat();
    }
    public static getAll1StYearStudents() {
        return Array.from({ length: 5 }, (_, i) => `S${i + 1}`);
    }
    public static getAll2NdYearStudents() {
        return Array.from({ length: 4 }, (_, i) => `Q${i + 1}`);
    }
    public static getAll3RdYearStudents() {
        return Array.from({ length: 4 }, (_, i) => `G${i + 1}`);
    }
}
